(() => {
    const overhead = document.getElementById('overhead');
    const videos = document.querySelectorAll('video');
    const recordings = document.querySelectorAll('#recordings a');
    const moments = document.querySelectorAll('.moments a');
    const fullDuration = Number(recordings[1].dataset.duration);
    let selected = recordings[0];

    const clock = seconds => {
        const time = Math.floor(seconds);
        const hours = Math.floor(time / 3600);
        const minutes = String(Math.floor(time / 60) % 60);
        return (hours ? hours + ':' + minutes.padStart(2, '0') : minutes)
            + ':' + String(time % 60).padStart(2, '0');
    };

    // Both overhead edits cover the same interval. Keep all cues in real seconds.
    const cue = link => Number(link.dataset.second) * Number(selected.dataset.duration) / fullDuration;

    function markMoment() {
        const current = overhead.paused ? null :
            Array.from(moments).reverse().find(link => overhead.currentTime >= cue(link) - 0.05);
        moments.forEach(link => {
            if (link === current) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
        });
    }

    function play(video, at) {
        video.controls = true;
        const overlay = video.nextElementSibling;
        const focused = document.activeElement === overlay;
        overlay.hidden = true;
        if (focused) video.focus({ preventScroll: true });
        if (at !== undefined) video.currentTime = at;
        video.play().catch(() => {
            // Native controls remain available if the browser needs another tap.
        });
    }

    videos.forEach(video => {
        const overlay = video.nextElementSibling;
        video.controls = false;
        overlay.hidden = false;
        overlay.addEventListener('click', () => play(video));
        video.addEventListener('play', () => {
            overlay.hidden = true;
            video.controls = true;
            videos.forEach(other => { if (video !== other) other.pause(); });
        });
        video.addEventListener('error', () => {
            overlay.hidden = true;
            video.controls = true;
        });
    });

    const normalClick = e => !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;
    recordings.forEach(link => {
        link.addEventListener('click', event => {
            if (!normalClick(event)) return;
            event.preventDefault();
            if (link === selected) {
                if (overhead.paused) play(overhead);
                return;
            }
            const fraction = overhead.ended ? 0 : overhead.currentTime / Number(selected.dataset.duration);
            selected.removeAttribute('aria-current');
            selected = link;
            link.setAttribute('aria-current', 'true');
            const duration = Number(link.dataset.duration);
            document.getElementById('duration').textContent = clock(Math.round(duration));
            overhead.setAttribute('aria-label', link.textContent + ' of the titration from above, silent');
            moments.forEach(moment => {
                const time = cue(moment);
                moment.href = link.href + '#t=' + time.toFixed(2);
                moment.querySelector('.stamp').textContent = clock(time);
            });
            overhead.src = link.href;
            play(overhead, fraction * duration);
        });
    });

    moments.forEach(link => {
        link.addEventListener('click', event => {
            if (!normalClick(event)) return;
            event.preventDefault();
            play(overhead, cue(link));
            const rect = overhead.getBoundingClientRect();
            if (rect.top < 0 || rect.bottom > window.innerHeight) {
                document.getElementById('footage').scrollIntoView({ block: 'start' });
            }
        });
    });
    for (const name of ['play', 'pause', 'timeupdate']) overhead.addEventListener(name, markMoment);
})();
