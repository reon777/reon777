---
title: Claude Code デスクトップアプリで、次に見るべきセッションを ⌘E で開く
date: 2026-12-23 17:00:00
tags:
  - AI
  - ClaudeCode
  - Mac
---

Claude Code のデスクトップアプリで、次に自分が見るべきセッションを `⌘E` 一発で開けるようにした
めちゃくちゃ便利なので紹介します

![セッションの一覧（左）。どれを次に見ればいいのか分かりにくい](/images/claude-next-session-app.png)

### 困っていたこと

セッションをいくつも並行で動かしていると、どれが自分待ちなのか分からなくなる

今までは一覧の上から順に1つずつ開いて確認していた
一番下まで見て上に戻ってきても、まだ作業中だったりする

<!-- more -->

### まず、標準のショートカットがある

`⌘⇧J` を押すと、自分の返事や許可を待っているセッションに移動できる
公式ドキュメントのショートカット一覧には見当たらなかった（アプリのバージョンは 19.39161.7）

これだけでもかなり便利だけど、次のものには止まらない

- 作業が終わっていて、まだ見ていないセッション
- 一度見たけど、まだ対応していないセッション

自分はこっちも回りたかったので、自作した

### できること

`⌘E` を押すたびに、次の順で1つずつ開く

1. 選択肢の質問を出しているか、コマンドの実行などの許可を待って止まっているもの
2. 「次にやること」が残っているもの（既読も含む）
3. 作業が終わっていて、まだ見ていないもの

一度開いたものは後ろに回るので、押し続けると一巡する

次のものは飛ばす

- 作業中のセッション
- 別のセッションから始まった子のセッション
- 7日より前のセッション
- 定期実行のうち、問題なく終わったものと、同じ名前の古いもの

### 仕組み

![⌘E を押してからセッションが切り替わるまで](/images/claude-next-session-flow.png)

1. Karabiner-Elements が `⌘E` を受け取って、launchd にスクリプトの実行を頼む
2. launchd が動かした Python のスクリプトが、アプリの残しているセッションの記録を読んで、1つ選ぶ
3. `claude://` で始まるリンクを開くと、アプリがそのセッションに切り替わる

Karabiner はキーの置き換えだけじゃなくて、`shell_command` でコマンドも実行できる

launchd は、macOS に最初から入っている、プログラムを起動する係
Karabiner から直接スクリプトを動かすと優先度が低くなって、Mac が重いときに数秒待たされた。launchd に頼むと、普通のアプリと同じ優先度で動かせる

セッションの記録はここに JSON で入っている

```
~/Library/Application Support/Claude/claude-code-sessions/
```

使ったのは主にこのあたり

| 項目 | 中身 |
| :-- | :-- |
| `lastTurnEdgeAt` | 最後に Claude の作業が終わった時刻 |
| `lastFocusedAt` | 最後に自分が開いた時刻 |
| `turnOpenAt` | 作業中だけ入っている |
| `postTurnSummary.needs_action` | ユーザーが次にやること |
| `spawnedFrom` | どのセッションから始まったか |

`lastTurnEdgeAt` が `lastFocusedAt` より新しければ未読、と判断している
`needs_action` には「下書きを確認して『送って』と返信」のような文が入っている。これがあるおかげで、既読でも対応が残っているものを拾える

許可待ちかどうかはこの記録では分からないので、アプリのログ（`~/Library/Logs/Claude/main.log`）を見ている
許可を求めた時と答えた時の両方が残るので、まだ答えていないものが許可待ちになる

スクリプトは記録とログを読むだけで、`⌘E` を押しても AI は動かない

### 設定方法

#### 1. スクリプトを置く

[Karabiner-Elements](https://karabiner-elements.pqrs.org/) を入れて、この記事の最後のスクリプトを次の場所に保存する

```
~/.config/karabiner/scripts/claude-next-session.py
```

`/usr/bin/python3` を使うので、入っていなければ `xcode-select --install` で入れる

開かずに順番だけ見ることもできる

```bash
/usr/bin/python3 ~/.config/karabiner/scripts/claude-next-session.py --list
```

#### 2. launchd に登録する

次の内容を `~/Library/LaunchAgents/local.claude-next-session.plist` に保存する

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>local.claude-next-session</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/sh</string>
    <string>-c</string>
    <string>exec /usr/bin/python3 "$HOME/.config/karabiner/scripts/claude-next-session.py"</string>
  </array>
  <key>ProcessType</key>
  <string>Interactive</string>
  <key>ThrottleInterval</key>
  <integer>1</integer>
</dict>
</plist>
```

保存したら、ターミナルで一度だけ実行する。次のログインからは自動で読み込まれる

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/local.claude-next-session.plist
```

登録しても、スクリプトが動くのは `⌘E` を押したときだけ

#### 3. Karabiner に登録する

Karabiner-Elements の「Complex Modifications」→「Add your own rule」に、次の内容を貼って保存する

```json
{
  "description": "Command + E → Claudeデスクトップの次に見るべきメインのセッション",
  "manipulators": [
    {
      "type": "basic",
      "from": {
        "key_code": "e",
        "modifiers": {
          "mandatory": [
            "left_command"
          ]
        }
      },
      "to": [
        {
          "shell_command": "/bin/launchctl kickstart gui/$(id -u)/local.claude-next-session"
        }
      ],
      "conditions": [
        {
          "type": "frontmost_application_if",
          "bundle_identifiers": [
            "^com\\.anthropic\\.claudefordesktop$"
          ]
        }
      ]
    }
  ]
}
```

`left_command` なので、左の ⌘ だけで効く
Claude アプリが前面にあるときだけ動くので、他のアプリの `⌘E` には影響しない

### 注意点

- 記録のファイルやログは公開された仕様ではないので、アプリの更新で動かなくなるかもしれない
- `needs_action` は AI の要約らしく、漏れたり、もう済んだものが残っていたりする
- 子のセッションが止まっていても開かない。こっちは標準の `⌘⇧J` で見る

もう終わったセッションはアーカイブしておくと、出てこなくなる

### スクリプト

<details>
<summary>claude-next-session.py（クリックで開く）</summary>

```python
#!/usr/bin/python3
"""Claude デスクトップで、次に自分が見るべきメインのセッションを開く。

Karabiner の ⌘E から呼ぶ。--list を付けると、開かずに順番だけを表示する。
アプリの内部ファイルを読むだけで、書き換えない。アプリの更新で動かなくなることがある。
"""
import glob
import json
import os
import re
import subprocess
import sys
import time

HOME = os.path.expanduser("~")
SESSIONS = HOME + "/Library/Application Support/Claude/claude-code-sessions/*/*/local_*.json"
TRANSCRIPTS = HOME + "/.claude/projects/*/{}.jsonl"
LOGS = [HOME + "/Library/Logs/Claude/" + n for n in ("main.log", "main1.log")]  # 新しい順
VISITS = HOME + "/.local/state/claude-next-session.json"
MIN, HOUR, DAY = 60_000, 3_600_000, 86_400_000
MAX_AGE = 7 * DAY          # これより古いものは出さない
SETTLE = 3 * MIN           # 終わった直後で要約がまだ無いものを待つ時間
STALLED = HOUR             # 「作業の途中」のまま止まったとみなす時間
ASKING_TOOLS = {"AskUserQuestion", "ExitPlanMode"}
PERMISSION = re.compile(
    rb"^(\S+ \S+) .*?(?:Emitted tool permission request (\S+) for .+ in session (\S+)"
    rb"|Received permission response for ([^\s:]+))", re.M)


def load():
    now, out = time.time() * 1000, {}
    for path in glob.glob(SESSIONS):
        try:
            if now - os.path.getmtime(path) * 1000 > MAX_AGE + DAY:
                continue
            with open(path) as f:
                s = json.load(f)
        except (OSError, ValueError):
            continue
        if s.get("sessionId") and not s.get("isArchived"):
            out[s["sessionId"]] = s
    return out


def asking_mid_turn(s):
    """作業の途中で、選択肢の質問を出して止まっているか。"""
    found = glob.glob(TRANSCRIPTS.format(s.get("cliSessionId") or "-"))
    if not found:
        return False
    try:
        with open(found[0], "rb") as f:
            f.seek(0, 2)
            f.seek(max(0, f.tell() - 300_000))
            lines = f.read().decode("utf-8", "replace").splitlines()
    except OSError:
        return False
    waiting = {}
    for line in lines:
        try:
            row = json.loads(line)
            content = row["message"]["content"]
        except (ValueError, KeyError, TypeError):
            continue
        if row.get("isSidechain") or not isinstance(content, list):
            continue
        for c in content:
            if not isinstance(c, dict):
                continue
            if c.get("type") == "tool_use" and c.get("name") in ASKING_TOOLS:
                waiting[c.get("id")] = True
            elif c.get("type") == "tool_result":
                waiting.pop(c.get("tool_use_id"), None)
    return bool(waiting)


def read_log(since):
    """アプリのログを、since より後の分だけ、後ろから少しずつ読む（全部で10MBを超えるため）。"""
    start = time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(since / 1000 - 1)).encode()
    log = b""
    for path in LOGS:
        try:
            with open(path, "rb") as f:
                pos = f.seek(0, 2)
                while pos > 0:
                    size = min(pos, 500_000)
                    pos -= size
                    f.seek(pos)
                    log = f.read(size) + log
                    first = re.search(rb"^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d", log, re.M)
                    if first and first[0] < start:
                        return log
        except OSError:
            break
    return log


def permission_requests(since):
    """アプリのログから、まだ答えていない許可の求めを {セッション: 最後に求めた時刻} で返す。"""
    waiting = {}
    for at, asked, sid, answered in PERMISSION.findall(read_log(since)):
        if asked:
            waiting[asked] = (sid.decode(), at.decode())
        else:
            waiting.pop(answered, None)
    out = {}
    for sid, at in waiting.values():
        try:
            ms = time.mktime(time.strptime(at, "%Y-%m-%d %H:%M:%S")) * 1000
        except ValueError:
            continue
        out[sid] = max(out.get(sid, 0), ms)
    return out


def classify(s, now, permissions):
    """(優先度, 理由) を返す。見なくてよければ None。"""
    edge = s.get("lastTurnEdgeAt") or 0
    if now - max(edge, s.get("lastActivityAt") or 0) > MAX_AGE:
        return None
    if s.get("turnOpenAt"):
        if asking_mid_turn(s):
            return (0, "質問への回答待ち")
        # 今の作業が始まる前の求めは、中断されて答えが残らなかったもの（ログの時刻は秒まで）
        if permissions.get(s["sessionId"], 0) >= s["turnOpenAt"] - 1000:
            return (0, "許可待ち")
        return None

    summary = s.get("postTurnSummary") or {}
    if s.get("postTurnSummaryFor") != s.get("lastAssistantUuid"):
        summary = {}
    todo = summary.get("needs_action")
    scheduled = bool(s.get("scheduledTaskId"))
    if todo:
        if scheduled:
            closed = {str(p.get("prNumber")) for p in s.get("prs") or [] if p.get("state") in ("MERGED", "CLOSED")}
            if closed & set(re.findall(r"#(\d+)", todo)):
                return None
        return (1, todo)

    if edge <= (s.get("lastFocusedAt") or 0):
        return None
    if summary.get("goes_on"):
        return (2, "途中のまま1時間以上止まっている") if now - edge > STALLED else None
    if not summary and now - edge < SETTLE:
        return None
    if scheduled and summary.get("status_category") == "completed":
        return None
    return (2, "終わっていて、まだ見ていない")


def candidates(sessions, visits, now):
    opened = [s["turnOpenAt"] for s in sessions.values() if s.get("turnOpenAt")]
    permissions = permission_requests(min(opened)) if opened else {}
    newest_run = {}
    for s in sessions.values():
        if s.get("scheduledTaskId"):
            key = (s["scheduledTaskId"], s.get("title"))
            newest_run[key] = max(newest_run.get(key, 0), s.get("createdAt") or 0)
    rows = []
    for sid, s in sessions.items():
        # 子のセッションは開かない（親がアーカイブ済みなら、一覧で独立して見えるので対象にする）
        if (s.get("spawnedFrom") or {}).get("sessionId") in sessions:
            continue
        if s.get("scheduledTaskId") and (s.get("createdAt") or 0) < newest_run[(s["scheduledTaskId"], s.get("title"))]:
            continue
        c = classify(s, now, permissions)
        if not c:
            continue
        edge = s.get("lastTurnEdgeAt") or 0
        visited = visits.get(sid, 0)
        seen = visited > edge
        # まだ回っていないものを優先度・新しい順に。回ったものは、前に開いたのが古い順に後ろへ
        rows.append(((1, visited, 0) if seen else (0, c[0], -edge), sid, s.get("title") or "", c[1]))
    return sorted(rows)


def notify(text):
    subprocess.run(["osascript", "-e", 'display notification "%s" with title "Claude"' % text], check=False)


def main():
    now = time.time() * 1000
    try:
        with open(VISITS) as f:
            visits = json.load(f)
    except (OSError, ValueError):
        visits = {}
    sessions = load()
    rows = candidates(sessions, visits, now)
    if "--list" in sys.argv:
        for key, sid, title, why in rows:
            print(("済 " if key[0] else "   ") + title + " | " + why)
        return
    if not sessions:
        notify("セッションの記録を読めませんでした")
        return
    current = max(sessions.values(), key=lambda s: s.get("lastFocusedAt") or 0)["sessionId"]
    target = next((r for r in rows if r[1] != current), None)
    if not target:
        notify("ほかに見るべきセッションはありません")
        return
    visits = {k: v for k, v in visits.items() if now - v < MAX_AGE}
    visits[target[1]] = now
    if any(r[1] == current for r in rows):
        visits[current] = now - 1
    os.makedirs(os.path.dirname(VISITS), exist_ok=True)
    with open(VISITS, "w") as f:
        json.dump(visits, f)
    subprocess.run(["open", "claude://claude.ai/epitaxy/" + target[1]], check=False)


if __name__ == "__main__":
    main()
```

</details>
