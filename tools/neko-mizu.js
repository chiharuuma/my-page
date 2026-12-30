// メニューバーの小さな猫。1時間ごとに「水を飲もう」と知らせる。
// 猫を押すと、また1時間を数え直す。
// 動かす: osascript -l JavaScript tools/neko-mizu.js
ObjC.import('Cocoa');

function run(argv) {
  var interval = (Number(argv[0]) || 3600) * 1000; // 試す時は秒数を渡せる
  var nextAt = Date.now() + interval;
  var alerting = false;

  var sa = Application.currentApplication();
  sa.includeStandardAdditions = true;

  var app = $.NSApplication.sharedApplication;
  app.setActivationPolicy($.NSApplicationActivationPolicyAccessory);

  var item = $.NSStatusBar.systemStatusBar.statusItemWithLength($.NSVariableStatusItemLength);

  function show() {
    if (alerting) {
      item.button.title = '🙀💧 水を飲もう';
      item.button.toolTip = '押したら、また1時間';
    } else {
      var min = Math.max(0, Math.ceil((nextAt - Date.now()) / 60000));
      item.button.title = '🐱';
      item.button.toolTip = 'つぎの水まで あと' + min + '分';
    }
  }

  ObjC.registerSubclass({
    name: 'NekoMizu',
    methods: {
      'tick:': {
        types: ['void', ['id']],
        implementation: function () {
          if (!alerting && Date.now() >= nextAt) {
            alerting = true;
            $.NSBeep();
            try { sa.displayNotification('水を飲もう', { withTitle: '🐱 ねこ' }); } catch (e) {}
          }
          show();
        }
      },
      'clicked:': {
        types: ['void', ['id']],
        implementation: function () {
          alerting = false;
          nextAt = Date.now() + interval;
          show();
        }
      }
    }
  });

  var neko = $.NekoMizu.alloc.init;
  item.button.target = neko;
  item.button.action = 'clicked:';
  $.NSTimer.scheduledTimerWithTimeIntervalTargetSelectorUserInfoRepeats(1, neko, 'tick:', $(), true);
  show();
  app.run;
}
