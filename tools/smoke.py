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
log = adb('logcat', '-d')
if 'FATAL EXCEPTION' in log and PKG in log.split('FATAL EXCEPTION', 1)[1][:400]:
    sys.exit('アプリが落ちた')
print('OK')
