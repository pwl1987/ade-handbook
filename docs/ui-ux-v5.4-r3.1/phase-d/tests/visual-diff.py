#!/usr/bin/env python3
"""ADE V5.4 R3.1 阶段 D — 可重复的视觉差异计算。
运行（使用工作区自带 Pillow 的 Python）：
  <bundled-python> docs/ui-ux-v5.4-r3.1/phase-d/tests/visual-diff.py \
    baseline actual diff <report.json>
阈值：同一 Chrome、同一视口、DSF=1、固定字体/主题/数据/状态；每像素通道差 >2/255 计为变化像素。
  - 变化像素比例 <= 0.0001（0.01%）
  - 全图平均绝对通道差 <= 0.02（0–255）
这两个阈值远小于一次排版、字号、导航或主题变更的可见影响；阈值写入报告，不修改基线来消失败。
"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops
import numpy as np

CHANNEL_DELTA = 2
MAX_CHANGED_RATIO = 0.0001
MAX_MEAN_ABS_DELTA = 0.02


def main():
    if len(sys.argv) != 5:
        print(__doc__)
        raise SystemExit(2)
    baseline_dir = Path(sys.argv[1])
    actual_dir = Path(sys.argv[2])
    diff_dir = Path(sys.argv[3])
    report_path = Path(sys.argv[4])
    baseline_manifest = json.loads((baseline_dir / 'manifest.json').read_text())
    actual_manifest = json.loads((actual_dir / 'manifest.json').read_text())
    baseline_map = {(s['viewport'], s['state']): s for s in baseline_manifest['screenshots']}
    actual_map = {(s['viewport'], s['state']): s for s in actual_manifest['screenshots']}
    keys = sorted(set(baseline_map) | set(actual_map))
    pairs = []
    all_pass = True
    for key in keys:
        viewport, state = key
        b = baseline_map.get(key)
        a = actual_map.get(key)
        if not b or not a:
            pairs.append({'viewport': viewport, 'state': state, 'pass': False, 'reason': 'missing screenshot in one side'})
            all_pass = False
            continue
        bpath = baseline_dir / b['file'].split('baseline/', 1)[-1]
        apath = actual_dir / a['file'].split('actual/', 1)[-1]
        # manifest file paths are visual/baseline/<viewport>/<state>.png
        bpath = baseline_dir / viewport / (state + '.png')
        apath = actual_dir / viewport / (state + '.png')
        bimg = Image.open(bpath).convert('RGB')
        aimg = Image.open(apath).convert('RGB')
        entry = {'viewport': viewport, 'state': state, 'baseline': str(bpath), 'actual': str(apath)}
        if bimg.size != aimg.size:
            entry.update({'pass': False, 'reason': f'size mismatch {bimg.size} != {aimg.size}'})
            pairs.append(entry)
            all_pass = False
            continue
        bnp = np.asarray(bimg, dtype=np.int16)
        anp = np.asarray(aimg, dtype=np.int16)
        delta = np.abs(bnp - anp)
        changed_mask = delta.max(axis=2) > CHANNEL_DELTA
        changed = int(changed_mask.sum())
        total = bimg.width * bimg.height
        ratio = changed / total
        mean_abs = float(delta.mean())
        ok = ratio <= MAX_CHANGED_RATIO and mean_abs <= MAX_MEAN_ABS_DELTA
        entry.update({
            'width': bimg.width, 'height': bimg.height,
            'changedPixels': changed, 'totalPixels': total,
            'changedRatio': round(ratio, 9), 'meanAbsDelta': round(mean_abs, 6),
            'threshold': {'channelDelta': CHANNEL_DELTA, 'maxChangedRatio': MAX_CHANGED_RATIO, 'maxMeanAbsDelta': MAX_MEAN_ABS_DELTA},
            'pass': bool(ok)
        })
        if changed:
            # Bounding box in original pixel coordinates for triage.
            ys, xs = np.where(changed_mask)
            entry['changedBBox'] = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
            # Visual difference: changed pixels in red over a pale version of the actual screenshot.
            pale = Image.blend(aimg, Image.new('RGB', aimg.size, (255, 255, 255)), 0.78)
            red = Image.new('RGB', aimg.size, (185, 32, 32))
            pale.paste(red, mask=Image.fromarray((changed_mask * 255).astype('uint8'), 'L'))
            out = diff_dir / viewport / (state + '.png')
            out.parent.mkdir(parents=True, exist_ok=True)
            pale.save(out)
            entry['diffImage'] = str(out)
        else:
            entry['changedBBox'] = None
            entry['diffImage'] = None
        pairs.append(entry)
        if not ok:
            all_pass = False
    report = {
        'phase': 'ADE V5.4 R3.1 阶段 D',
        'comparison': f'{baseline_dir.name} vs {actual_dir.name}',
        'generatedAt': __import__('datetime').datetime.now().astimezone().isoformat(timespec='seconds'),
        'thresholds': {'channelDelta': CHANNEL_DELTA, 'maxChangedRatio': MAX_CHANGED_RATIO, 'maxMeanAbsDelta': MAX_MEAN_ABS_DELTA,
                       'justification': '同一 Chrome/视口/DSF=1/固定字体/主题/数据/状态；大于 2/255 的单通道差异计变化。0.01% 约为 1440×980 的 141 像素；一次文本、字号、导航、主题或布局变更通常影响远大于此。'},
        'summary': {'pairs': len(pairs), 'passed': sum(1 for p in pairs if p.get('pass')), 'failed': sum(1 for p in pairs if not p.get('pass')), 'allPass': bool(all_pass)},
        'baseline': {'manifest': str(baseline_dir / 'manifest.json'), 'build': baseline_manifest.get('build'), 'provenance': baseline_manifest.get('baselineProvenance')},
        'actual': {'manifest': str(actual_dir / 'manifest.json'), 'build': actual_manifest.get('build')},
        'pairs': pairs,
    }
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2))
    print(json.dumps({'summary': report['summary'], 'thresholds': report['thresholds']}, ensure_ascii=False))
    for p in pairs:
        if not p.get('pass'):
            print('FAIL', p['viewport'], p['state'], p.get('changedRatio'), p.get('meanAbsDelta'), p.get('changedBBox'))
    raise SystemExit(0 if all_pass else 1)


if __name__ == '__main__':
    main()
