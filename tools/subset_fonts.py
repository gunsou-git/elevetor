"""ゲームで使う文字だけを抜き出したフォントを fonts/ に作る。文章を変えたら実行し直す。

  npm pack @fontsource/dela-gothic-one @fontsource/m-plus-rounded-1c  を展開したフォルダを渡す:
  python3 tools/subset_fonts.py <dela の files> <rounded の files>
"""
import shutil, subprocess, sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
text = ''.join(p.read_text('utf-8') for p in [root / 'index.html', *sorted((root / 'js').glob('*.js'))])
chars = ''.join(sorted(set(text) | {chr(c) for c in range(0x20, 0x7f)}))
dela, rounded = map(Path, sys.argv[1:3])
for src, out in [(dela / 'dela-gothic-one-japanese-400-normal.woff2', 'dela'),
                 (rounded / 'm-plus-rounded-1c-japanese-500-normal.woff2', 'rounded-500'),
                 (rounded / 'm-plus-rounded-1c-japanese-800-normal.woff2', 'rounded-800')]:
    subprocess.run([sys.executable, '-m', 'fontTools.subset', str(src), f'--text={chars}', '--flavor=woff2',
                    '--layout-features=*', f'--output-file={root / "fonts" / (out + ".woff2")}'], check=True)
# 数字と英字は別ファイルに入っている
for src, out in [(dela / 'dela-gothic-one-latin-400-normal.woff2', 'dela-latin'),
                 (rounded / 'm-plus-rounded-1c-latin-500-normal.woff2', 'rounded-500-latin'),
                 (rounded / 'm-plus-rounded-1c-latin-800-normal.woff2', 'rounded-800-latin')]:
    shutil.copy(src, root / 'fonts' / (out + '.woff2'))
