var rwDaily = (function () {
    "use strict";
    var self = {};
    var EPOCH = Date.UTC(2026, 11, 22);
    var KEY = 'rw:daily';
    // original sentences; no repeated word inside a sentence so every swap is meaningful
    var SENTENCES = [
        'The old lighthouse keeper whistled at dawn',
        'My grandmother bakes bread every Sunday morning',
        'A small fox crept past the sleeping farmer',
        'Rain drummed softly on our tin roof',
        'She painted her front door bright yellow',
        'Two pelicans glided low over calm water',
        'Our neighbour grows giant pumpkins for fun',
        'He forgot his umbrella at the station',
        'Fresh snow covered every car on our street',
        'The baker sold out of croissants early',
        'A curious kitten chased its own shadow',
        'They planted forty trees along that river',
        'The library opens late on Thursday evenings',
        'My brother taught our parrot a silly song',
        'Strong winds scattered leaves across a quiet park',
        'The museum guard yawned during his shift',
        'We watched fireworks from a grassy hill',
        'Her bicycle has a basket full of tulips',
        'The ferry leaves for the island at noon',
        'A tiny snail climbed up my garden wall',
        'Grandpa still writes letters with a fountain pen',
        'The chess club meets after school today',
        'Bright stars filled the desert sky tonight',
        'Our teacher read us a spooky story',
        'The puppy buried my sock under the hedge',
        'A busker played violin outside the bakery',
        'Thick fog rolled in from the harbour',
        'She learned three new words before breakfast',
        'The farmer counted sheep beside a stone wall',
        'Hot chocolate tastes better on cold days',
        'A gentle breeze carried the smell of lemons',
        'The robot vacuum got stuck under our sofa',
        'He swam across the lake without stopping',
        'Penguins waddled slowly toward the icy water',
        'My aunt collects postcards from every city',
        'The orchestra tuned up before the concert began',
        'Lightning lit up the whole valley briefly',
        'We shared warm soup around a campfire',
        'The clockmaker fixed an ancient pocket watch',
        'A heron stood perfectly still in shallow reeds',
        'Kids built a huge sandcastle by noon',
        'The train whistle echoed through quiet hills',
        'She solved the crossword in ten minutes',
        'Owls hunt for mice after dark',
        'Our tomatoes finally turned red this week',
        'The pilot announced a smooth landing ahead',
        'Bees buzzed busily around purple lavender bushes',
        'He keeps a spare key under the flowerpot',
        'The wizard lost his hat in a storm',
        'Every morning the rooster wakes our village',
        'A rainbow appeared right after heavy showers',
        'My sister plays drums in a jazz band',
        'The detective found a clue inside an envelope',
        'Ducks paddled happily across the village pond',
        'Old maps hang above the captain\'s desk',
        'The chef sprinkled basil over warm pasta',
        'Wild horses galloped along an empty beach',
        'Our class visited a chocolate factory yesterday',
        'The astronaut waved from inside her capsule',
        'Snowflakes melted quickly on my warm mittens'
    ].map(function (s) { return s.split(' '); });

    function pad(n) { return String(n).padStart(2, '0'); }
    function store() { try { return window.localStorage; } catch (e) { return null; } }
    self.get = function () {
        try { var v = store() && store().getItem(KEY); if (v) return JSON.parse(v); } catch (e) {}
        return {streak: 0, last: 0, played: 0, best: 0, days: {}};
    };
    function save(st) { try { store() && store().setItem(KEY, JSON.stringify(st)); } catch (e) {} }

    self.today = function (d) {
        d = d || new Date();
        return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5) + 1;
    };
    function rng(seed) {
        var a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) >>> 0;
            var t = a;
            t = Math.imul(t ^ t >>> 15, t | 1);
            t ^= t + Math.imul(t ^ t >>> 7, t | 61);
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    self.level = function (n) {
        var words = SENTENCES[((n - 1) % SENTENCES.length + SENTENCES.length) % SENTENCES.length];
        var r = rng(Math.imul(n, 2654435761) ^ 0x5eed), order, wrong, i, tries = 0;
        do {
            order = words.map(function (w, k) { return k; });
            for (i = order.length - 1; i > 0; i--) {
                var j = Math.floor(r() * (i + 1)), t = order[i];
                order[i] = order[j];
                order[j] = t;
            }
            wrong = order.filter(function (v, k) { return v !== k; }).length;
        } while (wrong < Math.ceil(words.length * 0.7) && ++tries < 50);
        return {
            id: 'daily', n: n, daily: true, unmovables: {},
            words: order.map(function (k) { return words[k]; }),
            correct_ordering: words.map(function (w, p) { return order.indexOf(p); })
        };
    };

    self.isDone = function (n) { return !!self.get().days[n || self.today()]; };

    self.record = function (n, res) {
        var st = self.get();
        if (st.days[n]) return st;
        st.streak = st.last === n - 1 ? st.streak + 1 : 1;
        st.last = n;
        st.played++;
        st.best = Math.max(st.best, st.streak);
        st.days[n] = res;
        var ks = Object.keys(st.days).map(Number).sort(function (a, b) { return a - b; });
        while (ks.length > 60) delete st.days[ks.shift()];
        save(st);
        return st;
    };

    self.liveStreak = function () {
        var st = self.get(), n = self.today();
        return st.last >= n - 1 ? st.streak : 0;
    };

    var SQ = {g: '\uD83D\uDFE9', x: '\u2B1C'};
    function row(bits) { return bits.split('').map(function (b) { return b === '1' ? SQ.g : SQ.x; }).join(''); }

    self.shareText = function (n, res, streak) {
        var rows = res.rows || [];
        if (rows.length > 6) rows = rows.slice(0, 2).concat(rows.slice(rows.length - 4));
        var t = Math.round(res.ms / 1000);
        return 'reWord Daily #' + n + ' \u2705 ' + res.swaps + ' swap' + (res.swaps === 1 ? '' : 's') +
            (res.hints ? ', ' + res.hints + ' hint' + (res.hints === 1 ? '' : 's') : ', no hints') +
            ', ' + Math.floor(t / 60) + ':' + pad(t % 60) + '\n' + rows.map(row).join('\n') +
            (streak > 1 ? '\n\uD83D\uDD25 ' + streak + '-day streak' : '');
    };

    self.shareUrl = function () { return location.origin + '/?daily'; };

    self.countdown = function () {
        var now = new Date(), mid = new Date(now);
        mid.setHours(24, 0, 0, 0);
        var s = Math.max(0, Math.round((mid - now) / 1000));
        return Math.floor(s / 3600) + 'h ' + pad(Math.floor(s % 3600 / 60)) + 'm';
    };

    self.share = function (text, say) {
        var url = self.shareUrl(), full = text + '\n' + url;
        try { window.th && window.th('track', 'share', {game: 'rewordgame', level: 'daily'}); } catch (e) {}
        if (navigator.share) {
            navigator.share({text: text, url: url}).catch(function () {});
            return;
        }
        self.copy(full, say);
    };
    self.copy = function (full, say) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(full).then(function () { say('Result copied to clipboard'); }, function () { say('Copy failed'); });
            return;
        }
        var ta = document.createElement('textarea');
        ta.value = full;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); say('Result copied to clipboard'); } catch (e) { say('Copy failed'); }
        document.body.removeChild(ta);
    };

    self.sentenceCount = SENTENCES.length;
    self.sentences = SENTENCES;
    return self;
})();
