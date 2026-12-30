// 画面の右上の隅に小さな猫。次の予定の名前と、始まるまであと何分かを出す。
// 予定はこのパソコンのカレンダーから読む。読めない時は yotei.txt を読む。
// 動かす: osascript -l JavaScript tools/neko-yotei.js
ObjC.import('Cocoa');
ObjC.import('EventKit');

// yotei.txt の書き方（1行に1つ。# で始まる行は読まない）
//   2026-12-31 14:00 歯医者
//   14:00 会議          ← 日付を省くと今日
function readYotei(path) {
  var text = $.NSString.stringWithContentsOfFileEncodingError($(path), $.NSUTF8StringEncoding, null);
  if (text.isNil()) return [];
  var today = new Date();
  var list = [];
  text.js.split(/\r?\n/).forEach(function (line) {
    line = line.trim();
    if (!line || line[0] === '#') return;
    var m = line.match(/^(?:(\d{4})-(\d{1,2})-(\d{1,2})\s+)?(\d{1,2}):(\d{2})\s+(.+)$/);
    if (!m) return;
    var d = m[1]
      ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
      : new Date(today.getFullYear(), today.getMonth(), today.getDate(), +m[4], +m[5]);
    list.push({ title: m[6], start: d.getTime() });
  });
  return list;
}

function run() {
  // yotei.txt は、このファイルの一つ上（my-page）に置く
  var here = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  var args = ObjC.deepUnwrap($.NSProcessInfo.processInfo.arguments);
  args.forEach(function (a) {
    if (/neko-yotei\.js$/.test(a)) {
      var abs = $(a).stringByStandardizingPath.js;
      if (abs[0] !== '/') abs = here + '/' + abs;
      here = $(abs).stringByDeletingLastPathComponent.stringByDeletingLastPathComponent.stringByStandardizingPath.js;
    }
  });
  var yoteiPath = here + '/yotei.txt';

  var store = $.EKEventStore.alloc.init;
  var EVENT = 0; // EKEntityTypeEvent
  function calendarOK() { return Number($.EKEventStore.authorizationStatusForEntityType(EVENT)) === 3; }
  if (Number($.EKEventStore.authorizationStatusForEntityType(EVENT)) === 0) {
    // はじめての時だけ、カレンダーを読んでいいかを Mac が聞いてくる
    try { store.requestFullAccessToEventsWithCompletion(function () {}); }
    catch (e) { store.requestAccessToEntityTypeCompletion(EVENT, function () {}); }
  }

  function readCalendar() {
    var now = $.NSDate.date;
    var end = $.NSDate.dateWithTimeIntervalSinceNow(7 * 24 * 3600);
    var pred = store.predicateForEventsWithStartDateEndDateCalendars(now, end, $());
    var events = store.eventsMatchingPredicate(pred);
    var list = [];
    for (var i = 0; i < events.count; i++) {
      var ev = events.objectAtIndex(i);
      if (ev.allDay) continue;
      list.push({ title: ev.title.js || '（名前なし）', start: ev.startDate.timeIntervalSince1970 * 1000 });
    }
    return list;
  }

  var source = '';
  function nextEvent() {
    var list;
    if (calendarOK()) {
      // 新しく許された時のために、読む前に知らせ直す
      store.reset;
      list = readCalendar();
      source = 'カレンダー';
    } else {
      list = readYotei(yoteiPath);
      source = 'yotei.txt';
    }
    var now = Date.now();
    list = list.filter(function (e) { return e.start > now; });
    list.sort(function (a, b) { return a.start - b.start; });
    return list[0];
  }

  function untilText(ms) {
    var min = Math.ceil(ms / 60000);
    if (min < 60) return 'あと' + min + '分';
    var h = Math.floor(min / 60), m = min % 60;
    if (h >= 24) return 'あと' + Math.floor(h / 24) + '日';
    return 'あと' + h + '時間' + (m ? m + '分' : '');
  }

  var app = $.NSApplication.sharedApplication;
  app.setActivationPolicy($.NSApplicationActivationPolicyAccessory);

  var win = $.NSPanel.alloc.initWithContentRectStyleMaskBackingDefer(
    $.NSMakeRect(0, 0, 200, 34),
    $.NSWindowStyleMaskBorderless | $.NSWindowStyleMaskNonactivatingPanel,
    $.NSBackingStoreBuffered, false);
  win.level = $.NSFloatingWindowLevel;
  win.collectionBehavior = $.NSWindowCollectionBehaviorCanJoinAllSpaces | $.NSWindowCollectionBehaviorStationary;
  win.opaque = false;
  win.backgroundColor = $.NSColor.clearColor;
  win.movableByWindowBackground = true;
  win.hasShadow = true;

  // 角の丸い、うす黒い板
  var view = $.NSBox.alloc.initWithFrame($.NSMakeRect(0, 0, 200, 34));
  view.boxType = 4; // NSBoxCustom
  view.borderWidth = 0;
  view.cornerRadius = 10;
  view.fillColor = $.NSColor.colorWithWhiteAlpha(0.1, 0.75);
  view.contentViewMargins = $.NSMakeSize(0, 0);
  win.contentView = view;

  var lbl = $.NSTextField.labelWithString($('🐱'));
  lbl.translatesAutoresizingMaskIntoConstraints = true;
  lbl.font = $.NSFont.systemFontOfSize(13);
  lbl.textColor = $.NSColor.whiteColor;
  view.addSubview(lbl);

  var placed = false;
  function show() {
    var ev = nextEvent();
    var title, text;
    if (ev) {
      title = ev.title.length > 20 ? ev.title.slice(0, 20) + '…' : ev.title;
      text = '🐱 ' + title + '  ' + untilText(ev.start - Date.now());
    } else {
      text = '🐱 次の予定はなし';
    }
    lbl.stringValue = $(text);
    lbl.toolTip = $('読んだ所: ' + source);
    lbl.sizeToFit;
    var w = lbl.frame.size.width + 24, h = 34;
    lbl.setFrameOrigin($.NSMakePoint(12, (h - lbl.frame.size.height) / 2));

    var f = win.frame;
    if (!placed) {
      // 最初は右上の隅（メニューバーのすぐ下）
      var vis = $.NSScreen.mainScreen.visibleFrame;
      win.setFrameDisplay($.NSMakeRect(vis.origin.x + vis.size.width - w - 12, vis.origin.y + vis.size.height - h - 8, w, h), true);
      placed = true;
    } else {
      // 動かされた後は、右の端をそろえたまま幅だけ変える
      win.setFrameDisplay($.NSMakeRect(f.origin.x + f.size.width - w, f.origin.y, w, h), true);
    }
  }

  ObjC.registerSubclass({
    name: 'NekoYotei',
    methods: {
      'tick:': { types: ['void', ['id']], implementation: function () { show(); } }
    }
  });
  var neko = $.NekoYotei.alloc.init;

  show();
  win.orderFrontRegardless;
  // 20秒ごとに読み直す
  $.NSTimer.scheduledTimerWithTimeIntervalTargetSelectorUserInfoRepeats(20, neko, 'tick:', $(), true);
  app.run;
}
