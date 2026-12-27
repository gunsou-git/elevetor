"""起動中のAndroidエミュレーターにAPKを入れ、1日分を操作して確かめる。
使い方: python3 tools/smoke.py app-debug.apk"""
import re, subprocess, sys, time
import xml.etree.ElementTree as ET

PKG = 'io.github.gunsougit.elevetor'
def adb(*a, check=True):
    return subprocess.run(['adb', *a], check=check, capture_output=True, text=True, timeout=120).stdout
def nodes():
    adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml', check=False)
    try:
        root = ET.fromstring(adb('exec-out', 'cat', '/sdcard/ui.xml', check=False))
    except ET.ParseError:
        return []
    return [((n.get('text') or '') + (n.get('content-desc') or ''), n) for n in root.iter('node')]
def find(*words, wait=90):
    end = time.time() + wait
    seen = []
    while time.time() < end:
        seen = nodes()
        for t, n in seen:
            if any(w in t for w in words):
                return t, n
            # ほかのアプリの警告だけ閉じる。このゲームが落ちた警告なら失敗にする
            if "isn't responding" in t or 'has stopped' in t or 'keeps stopping' in t:
                if '言い訳' in t: sys.exit('アプリの警告: ' + t)
                print('ほかのアプリの警告を閉じた:', t)
                for t2, n2 in seen:
                    if t2 in ('Wait', 'Close app'): tap(n2); break
        time.sleep(1)
    shot('failed')
    sys.exit(f'見つからない: {words}\n画面: {[t for t, _ in seen if t]}')
def tap(n):
    a, b, c, d = map(int, re.findall(r'\d+', n.get('bounds')))
    adb('shell', 'input', 'tap', str((a + c) // 2), str((b + d) // 2))
def shot(name):
    with open(f'shot-{name}.png', 'wb') as f:
        f.write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)

adb('install', '-r', sys.argv[1])
adb('logcat', '-c', check=False)
adb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed')  # 全画面の案内を出さない
print('WebView', re.findall(r'versionName=(\S+)', adb('shell', 'dumpsys', 'package', 'com.google.android.webview', check=False))[:1])
adb('shell', 'am', 'start', '-W', '-n', f'{PKG}/.MainActivity')
_, start = find('エレベーターに乗る', wait=180); shot('title'); tap(start)
find('曜の'); shot('play')
_, go = find('言い訳する')
box = list(map(int, re.findall(r'\d+', go.get('bounds'))))
w, h = map(int, re.findall(r'(\d+)x(\d+)', adb('shell', 'wm', 'size'))[-1])
print('ボタンの位置', box, '画面', w, h)
if box[2] > w or box[3] > h or box[3] - box[1] < 60: sys.exit('ボタンが画面に収まっていない')
t, _ = find('言い訳成立', '言い訳失敗'); shot('result'); print('結果画面:', t)   # 30秒待つと時間切れになる
_, nxt = find('翌朝も遅刻する'); tap(nxt)
find('火曜の'); print('火曜に進んだ')
adb('shell', 'input', 'keyevent', 'BACK'); find('から続ける'); print('戻るボタンでタイトルへ')
adb('shell', 'am', 'force-stop', PKG)
adb('shell', 'am', 'start', '-W', '-n', f'{PKG}/.MainActivity')
find('火曜から続ける'); print('再起動後も続きが残る')
if '--ads' in sys.argv:  # 無料の言い直しを使ったあと、テスト用広告を見て言い直せるか
    tap(find('火曜から続ける')[1])
    seen_ad = False
    for _ in range(4):
        t, _n = find('言い訳成立', '言い訳失敗')
        adb('shell', 'input', 'swipe', '540', '1500', '540', '900', '300')
        t, n = find('動画広告を見て', 'もう一度言い直す', wait=60); print('ボタン:', t)
        tap(n)
        if '動画広告' in t: seen_ad = True; break
        find('火曜の')
    if not seen_ad: sys.exit('広告のボタンが出ない')
    time.sleep(8); shot('ad')
    top = adb('shell', 'dumpsys', 'activity', 'activities', check=False)
    act = re.findall(r'(?:topResumedActivity|mResumedActivity|ResumedActivity)\S* .*?(\S+/\S+)', top)[:1]; print('前面:', act)
    if not act or 'MainActivity' in act[0]:
        print(adb('logcat', '-d', '-s', 'Ads')); sys.exit('広告が表示されない')
    end = time.time() + 90
    while time.time() < end:
        ns = nodes()
        if any('火曜の' in t for t, _ in ns): print('広告のあと、言い直しが始まった'); break
        for t, n in ns:
            if t.strip().lower() in ('close', 'close ad', 'close button', '閉じる', '×', 'x', 'got it') or 'close' in (n.get('resource-id') or '').lower():
                tap(n); break
        time.sleep(3)
    else:
        shot('ad-stuck'); print([(t, n.get('resource-id'), n.get('class'), n.get('bounds')) for t, n in nodes()][:40]); sys.exit('広告を閉じたあとに戻れない')
log = adb('logcat', '-d')
if 'FATAL EXCEPTION' in log and PKG in log.split('FATAL EXCEPTION', 1)[1][:400]:
    sys.exit('アプリが落ちた')
print('OK')
