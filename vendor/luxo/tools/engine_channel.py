"""46Wen: the SmartX playback devices Engine Sound (lfb-enginesound) plays into, opened exactly as it does.

Its synthesizer runs as nobody with the group mgu_alsa, opens the device non-blocking, S16 interleaved, with
resampling allowed and a 96 ms buffer (64 ms when that is refused). The process here gives up root for the same user
and groups before it opens the device, so the device's lock and memory files stay as Engine Sound leaves and expects
them. The AudioManager side (who is connected to the speakers) is the app's: engine-channel.js.
"""
import ctypes as c
import errno
import grp
import os
import pwd
import queue
import re
import time

from diagnostic_support import AudioError
from overlay_bridge import (AlsaOutput, RATE, SND_PCM_ACCESS_RW_INTERLEAVED, SND_PCM_FORMAT_S16_LE,
    SND_PCM_NONBLOCK, SND_PCM_PLAYBACK, SUSPENDED)

SHM = "/dev/shm"
OVERLAY = "Media_Overlay_Converter_Source"
LATENCY_US = (96000, 64000)
WAIT_S = 0.06


def channel_device(channel, shm=SHM):
    """The ALSA name for a channel: Engine Sound's own two defaults (route.js EXCLUSIVE and MIX_DEFAULT)."""
    if channel == "engine":
        return "plug:smartx:CarLifeMedia_CF_48_STEREO"
    if channel != "overlay":
        raise AudioError("CHANNEL_UNKNOWN")
    found = set()
    try:
        for name in os.listdir(shm):
            match = re.fullmatch(r"smartx_(" + OVERLAY + r"_CF_\d+_[A-Za-z0-9_]+?)_p_(?:connection|ringbuffer)", name)
            if match:
                found.add(match.group(1))
    except OSError:
        pass
    best = sorted(found, key=lambda name: ("_48_" not in name, "STEREO" not in name, name))
    return "plug:smartx:" + (best[0] if best else OVERLAY + "_CF_24_MONO")


def become_engine_sound():
    """The user, groups, umask and scheduling of lfb-enginesound.service."""
    os.umask(0o022)
    if os.geteuid() != 0:
        return
    try:
        user, audio = pwd.getpwnam("nobody").pw_uid, grp.getgrnam("mgu_alsa").gr_gid
        group = grp.getgrnam("tm_oap_app").gr_gid
    except KeyError as error:
        raise AudioError("CHANNEL_ACCESS", str(error))
    try:
        os.sched_setscheduler(0, os.SCHED_RR, os.sched_param(2))
    except OSError:
        pass        # refused: normal priority, as Engine Sound then
    try:
        os.setgroups([audio, group])
        os.setgid(group)
        os.setuid(user)
    except OSError as error:
        raise AudioError("CHANNEL_ACCESS", str(error))


class ChannelPcm(AlsaOutput):
    """Stereo S16 at 48 kHz into a SmartX device; the plug converts (the overlay takes 24 kHz mono)."""
    def __init__(self, device, lib=None, clock=time.monotonic, sleep=time.sleep):
        self.lib = lib or c.CDLL("libasound.so.2")
        self.clock, self.sleep = clock, sleep
        self.channels, self.supported_channels = 2, [2]
        self.handle = c.c_void_p()
        p, i, u = c.c_void_p, c.c_int, c.c_uint
        for name, args, result in (
                ("snd_pcm_open", [c.POINTER(p), c.c_char_p, i, i], i),
                ("snd_pcm_set_params", [p, i, i, u, u, i, u], i),
                ("snd_pcm_writei", [p, p, c.c_ulong], c.c_long),
                ("snd_pcm_recover", [p, i, i], i),
                ("snd_pcm_drop", [p], i),
                ("snd_pcm_close", [p], i),
                ("snd_strerror", [i], c.c_char_p)):
            function = getattr(self.lib, name)
            function.argtypes, function.restype = args, result
        self._check(self.lib.snd_pcm_open(c.byref(self.handle), device.encode("ascii"), SND_PCM_PLAYBACK, SND_PCM_NONBLOCK))
        for latency in LATENCY_US:
            result = self.lib.snd_pcm_set_params(self.handle, SND_PCM_FORMAT_S16_LE, SND_PCM_ACCESS_RW_INTERLEAVED,
                2, RATE, 1, latency)
            if result >= 0:
                break
        try:
            self._check(result)
        except OSError:
            self.close()
            raise

    def write(self, frame):
        """All of a block, waiting a little for room; the rest is dropped while nobody reads the device."""
        buf = c.create_string_buffer(frame, len(frame))
        total, written = len(frame) // 4, 0
        until = self.clock() + WAIT_S
        recovered = 0
        while written < total:
            result = self.lib.snd_pcm_writei(self.handle, c.byref(buf, written * 4), total - written)
            if result in (-errno.EPIPE, -SUSPENDED) and recovered < 2:
                self._check(self.lib.snd_pcm_recover(self.handle, result, 1))
                recovered += 1
            elif result == -errno.EAGAIN or result == 0:
                if self.clock() >= until:
                    break
                self.sleep(0.004)
            else:
                self._check(result)
                written += result
        return written


def channel_worker(device, channels, frames, feedback, stop):
    """The process of its own that plays (audio_backend.ProcessOutput)."""
    pcm = None
    try:
        become_engine_sound()
        pcm = ChannelPcm(device)
        feedback.send({"ready": True, "channels": 2, "supportedChannels": [2]})
        total = 0
        while not stop.is_set():
            try:
                frame = frames.get(timeout=0.1)
            except queue.Empty:
                continue
            written = pcm.write(frame)
            total += written
            if written * 4 < len(frame):
                # nobody read for a while: old blocks would only come late, for good
                while True:
                    try:
                        frames.get_nowait()
                    except queue.Empty:
                        break
            feedback.send({"writtenFrames": total})
    except (OSError, AudioError, AttributeError) as error:
        feedback.send({"error": getattr(error, "code", "ALSA_OPEN_FAILED"), "detail": str(error)[:256]})
    finally:
        if pcm:
            pcm.close()
        feedback.close()
