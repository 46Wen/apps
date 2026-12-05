"""Offline inventory and reporting with a small, explicitly synthetic device catalog."""
import contextlib
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'apps/tomwrks_sound'))
import logfahrt_worker as worker


class InventoryTest(unittest.TestCase):
    def test_denied_catalog(self):
        with patch.object(worker, 'read_text', side_effect=PermissionError('EACCES')):
            self.assertIn('EACCES', worker.probe(worker.catalog)['error'])

    def test_declared_provider_and_observed_ecu(self):
        fixture = {'interfaces': {'bench.motion': {'ecuName': 'Bench ECU', 'fields': {'speed': {'notifier': {}}}},
                                  'bench.silent': {'ecuName': 'Silent ECU', 'fields': {}}},
                   'instanceIDs': {'bench.motion': {'front': 7}}}
        with patch.object(worker, 'read_text', return_value=json.dumps(fixture)):
            catalog = worker.catalog()
        self.assertEqual(catalog['bench.motion']['fields'], {'speed': ['notifier']})
        scan = {'catalog': {'result': catalog}, 'smartxEndpoints': {'error': 'EACCES'},
                'linuxSensors': {'result': {}}, 'ringBuffers': {'error': 'EACCES'}}
        routes = {'overlay': {'label': 'Overlay', 'device': 'smartx:overlay', 'source': 1, 'sink': 2},
                  'media': {'label': 'Media', 'device': 'smartx:media', 'sourceName': 'media', 'sink': 2}}
        init = dict(utc='2000-01-01T10:00:00Z', origin=1000, version='test', simulator=True,
                    declared={k: {} for k in fixture['interfaces']}, routes=routes)
        with tempfile.TemporaryDirectory() as root, patch.object(worker, 'system_scan', return_value=scan):
            trip = worker.Trip(Path(root), init)
            key = 'bench.motion@front.speed'
            sources = {key: {'iface': 'bench.motion'}, 'bench.silent.speed': {'iface': 'bench.silent'}}
            trip.add(dict(op='inventory', sources=sources, audio={}, at=3))
            trip.add(dict(kind='vehicle', seq=1, segment=1, at=10, iface='bench.motion', instance='front',
                          field='speed', value={'wheels': [1, 2], 'label': '<script>alert(1)</script>'}))
            with contextlib.redirect_stdout(io.StringIO()):
                trip.finish(dict(activeMs=20, at=23, limitMs=600000, dropped=0, accepted=1, sources=sources))
            with zipfile.ZipFile(trip.dir / trip.archive) as z:
                ecu = json.loads(z.read('ecu_inventory.json'))
                self.assertEqual(ecu['detected'], [{'ecuName': 'Bench ECU'}])
                self.assertIn('bench.silent', ecu['documentedAssignments'])
                self.assertIsNone(json.loads(z.read('audio_diagnostics.json'))['activeSoundEndpointPresent'])
                self.assertIn(key + '.wheels[1]', json.loads(z.read('timing_analysis.json'))['signals'])
                self.assertIn('<script>', z.read('vehicle_data.jsonl').decode())
        self.assertNotIn('<script>', worker.html_report([('Test', '<script>')], 'UTC'))

    def test_audio_inventory_is_a_snapshot(self):
        defs = {'media': {'sourceName': 'ActiveSoundMedia', 'sink': 9, 'device': 'smartx:ActiveSoundMedia_CF_48_STEREO'}}
        am = {'getListMainSources': {'reply': {'listMainSources': [{'sourceID': 3, 'name': 'ActiveSoundMedia'}]}},
              'getListMainSinks': {'reply': {'listMainSinks': [{'sinkID': 9}]}},
              'getListMainConnections': {'reply': {'listConnections': []}}}
        result = worker.route_evidence(defs, am, ['ActiveSoundMedia_CF_48_STEREO'])['media']
        self.assertEqual(len(result['endpoints']), 1)
        self.assertEqual(result['connectionsAtScan'], [])
        del am['getListMainConnections']
        self.assertIsNone(worker.route_evidence(defs, am, None)['media']['connectionsAtScan'])


if __name__ == '__main__':
    unittest.main()
