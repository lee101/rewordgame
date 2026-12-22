(function () {
    "use strict";
    window.APP = window.APP || {Routers: {}, Collections: {}, Models: {}, Views: {}};


    APP.Views['/'] = Backbone.View.extend({
        initialize: function (options) {
        },

        render: function () {
            var self = this;
            if (window.rwDaily && /(^|[?&])daily(=|&|$)/.test(location.search.slice(1))) {
                APP.renderDaily(self.$el);
                return self;
            }
            gameon.getUser(function (user) {
                if (user.levels_unlocked < fixtures.levels.length) {
                    var level = fixtures.levels[user.levels_unlocked];

                    APP.game = new rewordgame.Game(level);
                    APP.game.render(self.$el);
                }
                if (window.rwDaily) self.$el.prepend(APP.dailyBanner());
            });


            return self;
        }
    });

    var DAILY_CSS = '<style>.rw-daily{box-sizing:border-box;max-width:640px;margin:0 auto 14px;padding:12px 16px;border-radius:12px;background:#fff;' +
        'border:2px solid #f0c98a;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between;text-align:left}' +
        '.rw-daily b{color:#1f2937}.rw-daily span{color:#374151;font-size:15px}.rw-daily a,.rw-res button,.rw-res a.rw-btn{display:inline-block;padding:10px 18px;border-radius:22px;' +
        'background:#8a4a00;color:#fff;font-weight:700;text-decoration:none;border:0;font-size:16px;cursor:pointer}' +
        '.rw-daily a:hover,.rw-daily a:focus,.rw-res a.rw-btn:hover{background:#6d3a00;color:#fff;text-decoration:none}.rw-res button.s{background:#374151}' +
        '.rw-res{box-sizing:border-box;max-width:640px;margin:18px auto;padding:16px;border-radius:12px;background:#fff;border:2px solid #15803d;text-align:left;color:#1f2937}' +
        '.rw-res h2{margin:0 0 6px;font-size:22px;color:#14532d}.rw-res pre{white-space:pre-wrap;font:16px/1.45 ui-monospace,Menlo,Consolas,monospace;background:#f9fafb;' +
        'border:1px solid #d1d5db;border-radius:8px;padding:10px;margin:8px 0}.rw-res .rw-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
        '.rw-res [role=status]{font-weight:700;color:#166534;min-height:1.3em;margin:8px 0 0}.rw-res a{color:#1e3a8a}' +
        '.rw-live{min-height:1.3em;margin:8px 0 0;font-size:15px;color:#374151}.rw-kbd-help{font-size:14px;color:#4a5570;margin:8px 0 0}' +
        '.reword-word[tabindex]:focus{outline:3px solid #1e3a8a;outline-offset:2px}' +
        '.rw-daily a:focus-visible,.rw-res button:focus-visible,.rw-res a:focus-visible{outline:3px solid #1e3a8a;outline-offset:2px}</style>';

    APP.dailyBanner = function () {
        var n = rwDaily.today(), st = rwDaily.get(), res = st.days[n], streak = rwDaily.liveStreak();
        var msg = res ? '\u2713 Solved in ' + res.swaps + ' swaps' + (streak > 1 ? ' \u00b7 \uD83D\uDD25 ' + streak + '-day streak' : '')
            : (streak ? '\uD83D\uDD25 ' + streak + '-day streak, keep it going' : 'One new sentence a day, the same for everyone');
        var $b = $(DAILY_CSS + '<div class="rw-daily"><div><b>Daily sentence #' + n + '</b><br><span></span></div>' +
            '<a href="/?daily" data-bypass="1"></a></div>');
        $b.find('span').text(msg);
        $b.find('a').text(res ? 'See and share result' : 'Play today\'s sentence');
        return $b;
    };

    APP.renderDaily = function ($el) {
        var n = rwDaily.today(), level = rwDaily.level(n), done = rwDaily.get().days[n];
        $el.empty().append($(DAILY_CSS));
        function result(res) {
            var st = rwDaily.get(), streak = rwDaily.liveStreak(), text = rwDaily.shareText(n, res, streak);
            var $r = $('<section class="rw-res" aria-labelledby="rw-res-h"><h2 id="rw-res-h" tabindex="-1"></h2><p class="rw-sum"></p><pre aria-label="Shareable result"></pre>' +
                '<div class="rw-row"><button type="button" class="rw-share">Share result</button><button type="button" class="s rw-copy">Copy text</button>' +
                '<a class="rw-btn" href="/" data-bypass="1">Play the levels</a></div><p role="status" aria-live="polite"></p>' +
                '<p>Next sentence in <span class="rw-next"></span>. More daily puzzles: <a href="https://addictingwordgames.com/daily?ref=rewordgame" data-bypass="1">5 word dailies</a> and ' +
                '<a href="https://wordsmashing.com/daily?ref=rewordgame" data-bypass="1">Word Smashing daily board</a>.</p></section>');
            $r.find('h2').text('Solved! Daily sentence #' + n);
            $r.find('.rw-sum').text(res.swaps + ' swaps, ' + res.hints + ' hints. Streak: ' + streak + ' day' + (streak === 1 ? '' : 's') + ', best ' + st.best + '.');
            $r.find('pre').text(text);
            $r.find('.rw-next').text(rwDaily.countdown());
            var $s = $r.find('[role=status]');
            function say(m) { $s.text(m); }
            $r.find('.rw-share').on('click', function () { rwDaily.share(text, say); });
            $r.find('.rw-copy').on('click', function () { rwDaily.copy(text + '\n' + rwDaily.shareUrl(), say); });
            return $r;
        }
        if (done) {
            var $r = result(done);
            $el.append($r);
            return;
        }
        level.onSolved = function (res) {
            rwDaily.record(n, res);
            var $r = result(res);
            $el.append($r);
            setTimeout(function () { $r.find('h2').focus(); }, 50);
        };
        APP.game = new rewordgame.Game(level);
        var $wrap = $('<div></div>');
        $el.append($wrap);
        APP.game.render($wrap);
    };

    APP.Views['/level'] = Backbone.View.extend({
        initialize: function (options) {
            this.level = options.args[0];
        },

        render: function () {
            var self = this;

            APP.game = new rewordgame.Game(self.level);
            APP.game.render(self.$el);

            return self;
        }
    });


    APP.Views['/done-level'] = Backbone.View.extend({
        initialize: function (options) {
            this.level = options.args[0];
        },

        render: function () {
            var self = this;
            if (self.level.id >= fixtures.levels.length) {
                self.$el.html(evutils.render('static/templates/shared/donelevel.jinja2', {
                    wonGame: true
                }));

            } else {
                self.$el.html(evutils.render('static/templates/shared/donelevel.jinja2'));
                window.setTimeout(function () {
                    APP.router.level(fixtures.levels[self.level.id])
                }, 1000);
            }
            return self
        }
    });

    APP.Views['/contact'] = Backbone.View.extend({
        initialize: function (options) {
        },

        render: function () {
            this.$el.html(evutils.render('static/templates/shared/contact.jinja2'));
            return this;
        }
    });

    APP.Views['/about'] = Backbone.View.extend({
        initialize: function (options) {
        },

        render: function () {
            this.$el.html(evutils.render('static/templates/shared/about.jinja2'));
            return this;
        }
    });
    APP.Views['/terms'] = Backbone.View.extend({
        initialize: function (options) {
        },

        render: function () {
            this.$el.html(evutils.render('static/templates/shared/terms.jinja2'));
            return this;
        }
    });
    APP.Views['/privacy'] = Backbone.View.extend({
        initialize: function (options) {
        },

        render: function () {
            this.$el.html(evutils.render('static/templates/shared/privacy.jinja2'));
            return this;
        }
    });


    APP.Views.Header = Backbone.View.extend({
        initialize: function (options) {
            this.path = options.path;
        },

        render: function () {
            var self = this;
            gameon.getUser(function (user) {
                self.$el.html(evutils.render('static/templates/shared/header.jinja2', {'path': self.path, 'user': user}));
            });

            return self;
        }
    });

    APP.Views.Footer = Backbone.View.extend({
        initialize: function (options) {
            this.path = options.path;
        },

        render: function () {
            this.$el.html(evutils.render('static/templates/shared/footer.jinja2', {'path': this.path}));
            return this;
        }
    });

}());
