function thGame(e, level, extra) {
    var p = {game: 'rewordgame', level: level.id};
    for (var k in extra) p[k] = extra[k];
    try { window.th && window.th('track', e, p); } catch (x) {}
}

var rewordgame = (function () {
    "use strict";
    var self = {};

    self.Game = function (level) {
        var gameState = {};
        gameState.hintsUsed = 0;
        gameState.swaps = 0;
        gameState.t0 = Date.now();
        gameState.rows = [];
        APP.currentLevel = level.id;

        function construct() {
            thGame('game_started', level);

            var $html = $(evutils.render('static/templates/shared/game.jinja2'));
            var draggingStates = [];
            for (var i = 0; i < level.words.length; i++) {
                draggingStates.push(false);
            }

            var $mouseFollower = $('#mouse-follower');

            var $words = $('<div class="reword-words" role="group" aria-label="Sentence words, in their current order" aria-describedby="rw-kbd-help"></div>');
            var $live = $('<p class="rw-live" role="status" aria-live="polite"></p>');
            gameState.snapshot = function () {
                var $w = $words.find('.reword-word'), bits = '';
                for (var s = 0; s < $w.length; s++) bits += $w.eq(s).data('index') == level.correct_ordering[s] ? '1' : '0';
                gameState.rows.push(bits);
            };
            gameState.announce = function (msg) {
                $live.text('');
                setTimeout(function () { $live.text(msg); }, 30);
            };
            function relabel() {
                var $w = $words.find('.reword-word'), n = $w.length;
                $w.each(function (k) {
                    var $e = $(this), t = $e.text();
                    $e.attr('aria-label', t + ', word ' + (k + 1) + ' of ' + n + ($e.hasClass('reword-word--unmovable') ? ', locked' : ''));
                });
            }
            gameState.relabel = relabel;
            var $hintBtn = $('<button type="button" class="btn btn-warning reword-hint-btn">Hint</button>');
            $hintBtn.on('click', function () {
                var $wordEls = $words.find('.reword-word');
                for (var h = 0; h < $wordEls.length; h++) {
                    var $w = $wordEls.eq(h);
                    var currentIdx = $w.data('index');
                    if (currentIdx !== level.correct_ordering[h] && !level.unmovables[currentIdx]) {
                        $w.addClass('reword-word--hint');
                        gameState.hintsUsed++;
                        gameState.announce('Hint: ' + $w.text() + ' is in the wrong place');
                        setTimeout(function () {
                            $w.removeClass('reword-word--hint');
                        }, 2000);
                        return;
                    }
                }
            });
            for (var i = 0; i < level.words.length; i++) {

                var createReword = function (idx) {
                    var reSelf = {};

                    var word = level.words[idx];

                    var unmovableClass = '';
                    if (level.unmovables[idx]) {
                        reSelf.unmovable = true;
                        unmovableClass = ' reword-word--unmovable'
                    }
                    var $wordEl = $('<div class="reword-word' + unmovableClass + '" data-index="' + idx + '" role="button"' +
                        (level.unmovables[idx] ? ' aria-disabled="true"' : ' tabindex="0"') + '></div>').text(word);
                    $wordEl.on('keydown', function (evt) {
                        if (reSelf.unmovable) return;
                        var k = evt.which, $other = null;
                        if (k === 37 || k === 38) $other = $wordEl.prev('.reword-word');
                        else if (k === 39 || k === 40) $other = $wordEl.next('.reword-word');
                        else return;
                        evt.preventDefault();
                        if (!$other.length) { gameState.announce(word + ' is already at the ' + (k === 37 || k === 38 ? 'start' : 'end')); return; }
                        if (k === 37 || k === 38) $other.before($wordEl); else $other.after($wordEl);
                        $wordEl.focus();
                        gameState.swaps++;
                        relabel();
                        var pos = $words.find('.reword-word').index($wordEl) + 1;
                        if (!gameState.endHandler.turnEnd($words.find('.reword-word'))) {
                            gameState.announce('Moved ' + word + ' to position ' + pos + '. Swaps: ' + gameState.swaps);
                        }
                    });

                    reSelf.stopDragging = function () {
                        if (draggingStates[idx]) {
                            gameState.endHandler.turnEnd($words.find('.reword-word'));
                        }
                        draggingStates[idx] = false;
                        $('body').removeClass('cursor-grabbing');
                        $wordEl.removeClass('reword-word--selected');
                        $mouseFollower.hide();
                    };
                    reSelf.startDragging = function () {
                        draggingStates[idx] = true;
                        $('body').addClass('cursor-grabbing');
                        $mouseFollower.show();
                    };


                    $wordEl.on('mousedown touchstart', function (evt) {
                        if (reSelf.unmovable) {
                            return false;
                        }
                        reSelf.startDragging();
                        reSelf.mouseMove(evt);
                        return false;
                    });
                    reSelf.swapAnimate = function ($wordEl1, $wordEl2) {
                        animateTransitionFinished = false;
                        gameState.swaps++;

                        $wordEl2.animate({left: -$wordEl1.outerWidth()}, 100);
                        $wordEl1.animate({left: $wordEl2.outerWidth()}, 100, function () {
                            $wordEl2.detach();
                            $wordEl1.before($wordEl2);
                            $wordEl2.css({left: 0});
                            $wordEl1.css({left: 0});
                            animateTransitionFinished = true;
                            relabel();
                        })
                    };
                    var animateTransitionFinished = true;
                    reSelf.mouseMove = function (evt) {
                        if (draggingStates[idx]) {
                            if (evt.originalEvent && evt.originalEvent.touches) {
                                evt = evt.originalEvent.touches[0]
                            }
                            var mousePosX = evt.pageX;
                            var mousePosY = evt.pageY;

                            $wordEl.addClass('reword-word--selected');

                            $mouseFollower.text(word);
                            $mouseFollower.css({
                                left: mousePosX - $wordEl.width() / 2,
                                top: mousePosY - $wordEl.height() - (evt.radiusY || 0)
                            });

                            if (animateTransitionFinished) {
                                //todo get previous child properly
                                var $previous = $wordEl.prev();
                                if ($previous.length > 0) {

                                    var $previousBeforeXPos = $previous.offset().left + ($previous.outerWidth() / 2);
                                    if (mousePosX < $previousBeforeXPos) {
                                        //within same height band or above
                                        var $previousBeforeYPos = $previous.offset().top + $previous.outerHeight();
                                        if (mousePosY < $previousBeforeYPos) {
                                            reSelf.swapAnimate($previous, $wordEl)
                                        }
                                    }
                                }
                                var $next = $wordEl.next();
                                if ($next.length > 0) {
                                    //within same height band or bellow
                                    var $previousAfterXPos = $next.offset().left + ($next.outerWidth() / 2);
                                    if (mousePosX >= $previousAfterXPos) {
                                        var $previousAfterYPos = $next.offset().top;
                                        if (mousePosY > $previousAfterYPos) {
                                            reSelf.swapAnimate($wordEl, $next)
                                        }
                                    }
                                }
                            }
                        }
                    };

                    $(document).on('mousemove touchmove', reSelf.mouseMove);
                    $(document).on('mouseup touchend', function (evt) {
                        reSelf.stopDragging();
                    });

                    reSelf.render = function () {
                        return $wordEl;
                    };
                    return reSelf;
                };
                var word = createReword(i);
                $words.append(word.render());
            }

            $html.prepend('<p class="rw-level">' + (level.daily ? 'Daily sentence #' + level.n : 'Level ' + level.id + ' of ' + fixtures.levels.length) + '</p>');
            $html.append($words);
            $html.append($hintBtn);
            $html.append('<p id="rw-kbd-help" class="rw-kbd-help">Keyboard: Tab to a word, then use the arrow keys to move it left or right.</p>');

            $html.append($live);
            relabel();
            gameState.snapshot();
            gameState.endHandler = new gameState.EndHandler();
            gameState.endHandler.render($html.find('.mm-end-condition'));
            gameState.$html = $html;


            if (typeof GAMESAPI === 'object') {
                GAMESAPI.beginGameSession(
                    function (response) {
                        // success callback.  response.statusCode == 200
                    },
                    function (response) {
                        // error handler callback.  response.statusCode != 200
                    }
                );
            }
        }


        gameState.EndHandler = function () {
            var endSelf = {};
            endSelf.render = function (target) {
                endSelf.$target = $(target);
                if (level.moves) {
                    endSelf.$target.html('<p>Moves: ' + endSelf.moves + '</p>');
                }
                else {
                    endSelf.$target.html('<p>Time: <span class="gameon-clock"></span></p>');
                }
            };
            endSelf.setMoves = function (moves) {
                endSelf.moves = moves;
                if (moves <= 0) {
                    //todo settimeout so they can watch successanimation
                    endSelf.gameOver();
                    return;
                }
                endSelf.render(endSelf.$target);
            };

            endSelf.turnEnd = function ($words) {
                for (var i = 0; i < $words.length; i++) {
                if (gameState.solved) return true;
                if (gameState.snapshot) gameState.snapshot();
                    var $word = $words.eq(i);
                    if ($word.data('index') != level.correct_ordering[i]) {
                        return false;
                    }
                }
                //show done
                gameState.solved = true;
                gameState.announce('Solved! ' + gameState.swaps + ' swaps.');
                if (level.daily) {
                    thGame('game_completed', {id: 'daily'}, {won: true, hints_used: gameState.hintsUsed, swaps: gameState.swaps});
                    if (level.onSolved) level.onSolved({swaps: gameState.swaps, hints: gameState.hintsUsed, ms: Date.now() - gameState.t0, rows: gameState.rows});
                    return true;
                }

                //gameState.destruct();
                if (!gameState.thDone) {
                    gameState.thDone = true;
                    thGame('game_completed', level, {won: true, hints_used: gameState.hintsUsed});
                }
                gameon.getUser(function (user) {
                    if (user.levels_unlocked < level.id) {
                        user.saveLevelsUnlocked(level.id);
                    }
                    APP.doneLevel(level);
                });
            };
                return true;

            return endSelf;
        };


        gameState.render = function (target) {
            gameState.$target = $(target);
            gameState.$target.html(gameState.$html);
        };

        construct();
        return gameState;
    };

    return self;
})();
