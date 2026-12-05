"""Inspect output from the actual JS integration test, using an independent ZIP reader."""
import json
import sys
import zipfile

with zipfile.ZipFile(sys.argv[1]) as archive:
    assert archive.testzip() is None
    expected = ['session_info', 'vehicle_info', 'ecu_inventory', 'available_signals', 'audio_diagnostics',
                'timing_analysis', 'communication_errors', 'performance_metrics']
    docs = {name: json.loads(archive.read(name + '.json')) for name in expected}
    assert '<html' in archive.read('summary_report.html').decode()
    assert 'Vermutungen' in archive.read('README_AI_ANALYSIS.txt').decode()
    rows = [json.loads(line) for line in archive.read('vehicle_data.jsonl').splitlines()]
    assert len(rows) == docs['session_info']['rawRows']
    assert docs['session_info']['transportComplete'] and docs['session_info']['activeMs'] == 160
    assert docs['vehicle_info']['simulator'] and not docs['ecu_inventory']['detected']
    fields = docs['available_signals']['fields']
    assert any(v['status'] == 'unavailable' for v in fields.values())
    assert any(v['status'] == 'awaiting_event' for v in fields.values())
    rpm = next(v for k, v in docs['timing_analysis']['signals'].items() if k.endswith('actualValueRPMEngineCrankshaft'))
    assert rpm['invalid'] == rpm['identical'] == 1
    assert rpm['samples'] == 5 and rpm['intervalMs']['n'] == 3
    assert rpm['intervalMs']['min'] == 10 and rpm['intervalMs']['max'] == 30
    assert rpm['intervalMs']['mean'] == 20 and rpm['receptionHz'] == 50
    assert rpm['sourceLatencyMs'] is None and rpm['missingUpdates'] is None
    vehicle = {r['seq']: r for r in rows if r.get('kind') == 'vehicle'}
    assert all(r['sourceAt'] is None for r in vehicle.values())
    assert any(r.get('engine') and r.get('processedAt') >= r['at'] for r in vehicle.values())
    assert all(r['sampleSeq'] in vehicle for r in rows if r.get('kind') == 'socket' and r.get('sampleSeq'))
    assert docs['communication_errors']['audio socket']['count'] > 0
    assert docs['performance_metrics']['workerPeakRssKiB'] < 256*1024
    assert docs['performance_metrics']['peakAppRssBytes'] > 0
