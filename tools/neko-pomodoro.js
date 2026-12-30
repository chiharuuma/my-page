// 25分の作業と5分の休みを数える、小さな窓。
// 休みに入ると、猫が伸びをする。
// 動かす: osascript -l JavaScript tools/neko-pomodoro.js
ObjC.import('Cocoa');

var SIT = [
  '               ',
  '     /\\_/\\     ',
  '    ( -.- ) zz ',
  '     > ^ <     '
].join('\n');

var STRETCH = [
  [
    '               ',
    '     /\\_/\\     ',
    '    ( o.o )    ',
    '     > ^ <     '
  ],
  [
    '          __~  ',
    ' /\\_/\\   /   ) ',
    '( >w< )_/   /  ',
    ' \'\'\'\'    \'\'\'\'   '
  ],
  [
    '           __~ ',
    '  /\\_/\\  _/  ) ',
    '_( >w< )/   /  ',
    '\'\'\'\'\'\'    \'\'\'\'  '
  ],
  [
    '          __~  ',
    ' /\\_/\\   /   ) ',
    '( >w< )_/   /  ',
    ' \'\'\'\'    \'\'\'\'   '
  ]
].map(function (f) { return f.join('\n'); });

function run(argv) {
  // 試す時は秒数を渡せる: 作業 休み
  var WORK = (Number(argv[0]) || 25 * 60) * 1000;
  var REST = (Number(argv[1]) || 5 * 60) * 1000;

  var mode = 'work';      // 'work' か 'rest'
  var running = false;
  var left = WORK;        // 止めている間の残り
  var endAt = 0;          // 動いている間の終わる時刻
  var folded = false;
  var frame = 0;

  var sa = Application.currentApplication();
  sa.includeStandardAdditions = true;

  var app = $.NSApplication.sharedApplication;
  app.setActivationPolicy($.NSApplicationActivationPolicyAccessory);

  var FULL = { w: 240, h: 210 };
  var MINI = { w: 210, h: 44 };

  var win = $.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer(
    $.NSMakeRect(0, 0, FULL.w, FULL.h),
    $.NSWindowStyleMaskTitled | $.NSWindowStyleMaskClosable | $.NSWindowStyleMaskMiniaturizable,
    $.NSBackingStoreBuffered, false);
  win.title = 'ねこ時計';
  win.releasedWhenClosed = false;
  win.level = $.NSFloatingWindowLevel;
  win.collectionBehavior = $.NSWindowCollectionBehaviorCanJoinAllSpaces;

  function label(text, font) {
    var l = $.NSTextField.labelWithString($(text));
    l.font = font;
    l.alignment = $.NSTextAlignmentCenter;
    win.contentView.addSubview(l);
    return l;
  }

  var modeLabel = label('作業', $.NSFont.boldSystemFontOfSize(14));
  var timeLabel = label('25:00', $.NSFont.monospacedDigitSystemFontOfSizeWeight(36, 0));
  var catLabel = label(SIT, $.NSFont.userFixedPitchFontOfSize(13));

  function fmt(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(s / 60);
    s = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function remaining() { return running ? endAt - Date.now() : left; }

  function setMode(m) {
    mode = m;
    left = m === 'work' ? WORK : REST;
    endAt = Date.now() + left;
    frame = 0;
  }

  var startBtn, resetBtn, pinBox, foldBtn;

  function show() {
    var name = mode === 'work' ? '作業' : '休み';
    var t = fmt(remaining());
    if (folded) {
      timeLabel.font = $.NSFont.monospacedDigitSystemFontOfSizeWeight(18, 0);
      timeLabel.stringValue = $(name + ' ' + t + (mode === 'rest' ? ' 🐈' : ''));
    } else {
      timeLabel.font = $.NSFont.monospacedDigitSystemFontOfSizeWeight(36, 0);
      timeLabel.stringValue = $(t);
      modeLabel.stringValue = $(running ? name : name + '（止まっている）');
      catLabel.stringValue = $(mode === 'rest' && running ? STRETCH[frame % STRETCH.length] : SIT);
    }
    startBtn.title = $(running ? '止める' : '始める');
  }

  function layout() {
    var size = folded ? MINI : FULL;
    var top = win.frame.origin.y + win.frame.size.height;
    win.setContentSize($.NSMakeSize(size.w, size.h));
    var f = win.frame; // 上の端を動かさない
    win.setFrameOrigin($.NSMakePoint(f.origin.x, top - f.size.height));

    [modeLabel, catLabel, startBtn, resetBtn, pinBox].forEach(function (v) { v.hidden = folded; });
    if (folded) {
      timeLabel.frame = $.NSMakeRect(6, 10, 140, 24);
      foldBtn.frame = $.NSMakeRect(150, 8, 54, 28);
      foldBtn.title = $('広げる');
    } else {
      modeLabel.frame = $.NSMakeRect(10, 182, 220, 20);
      timeLabel.frame = $.NSMakeRect(10, 136, 220, 44);
      catLabel.frame = $.NSMakeRect(10, 56, 220, 76);
      startBtn.frame = $.NSMakeRect(8, 12, 70, 30);
      resetBtn.frame = $.NSMakeRect(78, 12, 40, 30);
      pinBox.frame = $.NSMakeRect(122, 16, 56, 22);
      foldBtn.frame = $.NSMakeRect(178, 12, 56, 30);
      foldBtn.title = $('畳む');
    }
    show();
  }

  ObjC.registerSubclass({
    name: 'NekoPomodoro',
    protocols: ['NSWindowDelegate'],
    methods: {
      'tick:': {
        types: ['void', ['id']],
        implementation: function () {
          if (running && Date.now() >= endAt) {
            setMode(mode === 'work' ? 'rest' : 'work');
            $.NSBeep();
            var msg = mode === 'rest' ? '休もう。猫と伸びをしよう' : 'また25分、がんばろう';
            try { sa.displayNotification(msg, { withTitle: '🐱 ねこ時計' }); } catch (e) {}
          }
          frame++;
          show();
        }
      },
      'toggle:': {
        types: ['void', ['id']],
        implementation: function () {
          if (running) { left = endAt - Date.now(); running = false; }
          else { endAt = Date.now() + left; running = true; }
          show();
        }
      },
      'reset:': {
        types: ['void', ['id']],
        implementation: function () {
          running = false;
          setMode('work');
          show();
        }
      },
      'pin:': {
        types: ['void', ['id']],
        implementation: function (sender) {
          win.level = sender.state ? $.NSFloatingWindowLevel : $.NSNormalWindowLevel;
        }
      },
      'fold:': {
        types: ['void', ['id']],
        implementation: function () { folded = !folded; layout(); }
      },
      'windowWillClose:': {
        types: ['void', ['id']],
        implementation: function () { app.terminate(null); }
      }
    }
  });

  var neko = $.NekoPomodoro.alloc.init;
  win.delegate = neko;

  function button(title, action) {
    var b = $.NSButton.buttonWithTitleTargetAction($(title), neko, action);
    win.contentView.addSubview(b);
    return b;
  }
  startBtn = button('始める', 'toggle:');
  resetBtn = button('↺', 'reset:');
  foldBtn = button('畳む', 'fold:');
  pinBox = $.NSButton.checkboxWithTitleTargetAction($('手前'), neko, 'pin:');
  pinBox.state = $.NSControlStateValueOn;
  win.contentView.addSubview(pinBox);

  layout();
  win.center;
  win.makeKeyAndOrderFront(null);
  app.activateIgnoringOtherApps(true);

  // 0.6秒ごと: 時計を更新し、休みの間は猫の絵を進める
  $.NSTimer.scheduledTimerWithTimeIntervalTargetSelectorUserInfoRepeats(0.6, neko, 'tick:', $(), true);
  app.run;
}
