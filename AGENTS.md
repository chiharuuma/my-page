[# 相棒への決まり

- この場所は、わたしの頁と小さな道具を作る場所。
- 日本語で短く答える。
- 消す・送る・公開する前は、必ずわたしに聞く。
- 鍵やパスワードは読まない・書かない。
- この場所の外のファイルには触らない。
- メモは `python3 tools/memo.py "一行の文"` で `memo.md` に日付つきで追記する（Windows は `python tools\memo.py "一行の文"`）。
- 水の猫を動かす: `nohup osascript -l JavaScript tools/neko-mizu.js >/dev/null 2>&1 &`（メニューバーに🐱。1時間ごとに知らせ、押すと数え直す）
- 水の猫を止める: `pkill -f neko-mizu.js`
- ねこ時計を動かす: `nohup osascript -l JavaScript tools/neko-pomodoro.js >/dev/null 2>&1 &`（25分作業・5分休みの小さな窓。休みに猫が伸びをする）
- ねこ時計を止める: 窓の ✕ を押す、または `pkill -f neko-pomodoro.js`
- 予定の猫を動かす: `nohup osascript -l JavaScript tools/neko-yotei.js >/dev/null 2>&1 &`（右上の隅に🐱と次の予定・あと何分。カレンダーが読めない時は yotei.txt）
- 予定の猫を止める: `pkill -f neko-yotei.js`
