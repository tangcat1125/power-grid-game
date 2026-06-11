const AUDIO_SYNTH = window.AUDIO_SYNTH = {
    playDingDing: function() {
        this.playFileOrSynth('ding.wav', true);
    },

    playDongDong: function() {
        // Force synthesized dong-dong to ensure a high-pitched, clear tom drum that cuts through BGM
        this.playSynthDongDong();
    },

    playFileOrSynth: function(filename, isDing) {
        const bgm = document.getElementById('bgm');
        if (bgm && bgm.muted) return; // Respect mute setting

        if (typeof Audio === 'undefined') {
            // Fallback for headless tests / Node environment
            if (isDing) {
                this.playSynthDingDing();
            } else {
                this.playSynthDongDong();
            }
            return;
        }

        try {
            const audio = new Audio(`assets/audio/${filename}`);
            audio.volume = isDing ? 0.4 : 0.65;

            let playPromise = audio.play();
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    // Play second time to make it "ding-ding" or "dong-dong"
                    setTimeout(() => {
                        const bgmCheck = document.getElementById('bgm');
                        if (bgmCheck && bgmCheck.muted) return;

                        const audio2 = new Audio(`assets/audio/${filename}`);
                        audio2.volume = isDing ? 0.4 : 0.65;
                        audio2.play().catch(e => console.log("Second audio file play prevented:", e));
                    }, isDing ? 150 : 220);
                }).catch(error => {
                    console.warn(`First audio file play failed, falling back to synth:`, error);
                    if (isDing) {
                        this.playSynthDingDing();
                    } else {
                        this.playSynthDongDong();
                    }
                });
            }
        } catch (e) {
            console.warn(`Failed to play audio file ${filename}, falling back to synth:`, e);
            if (isDing) {
                this.playSynthDingDing();
            } else {
                this.playSynthDongDong();
            }
        }
    },

    playSynthDingDing: function() {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();

            // First beep: 988Hz (B5), duration 0.12s
            this.beep(ctx, 988, 0.0, 0.12, 'sine');
            // Second beep: 1318Hz (E6), duration 0.2s, starts 0.08s later
            this.beep(ctx, 1318, 0.08, 0.2, 'sine');
        } catch (e) {
            console.warn("Web Audio play failed:", e);
        }
    },

    playSynthDongDong: function() {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();

            // First drum beat: 360Hz down to 90Hz, with a sharp transient click
            this.drum(ctx, 360, 90, 0.0, 0.15);
            this.beep(ctx, 1200, 0.0, 0.02, 'sine');

            // Second drum beat: 270Hz down to 70Hz, starts 0.13s later, with transient click
            this.drum(ctx, 270, 70, 0.13, 0.15);
            this.beep(ctx, 1000, 0.13, 0.02, 'sine');
        } catch (e) {
            console.warn("Web Audio play failed:", e);
        }
    },

    beep: function(ctx, freq, startTime, duration, type = 'sine') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime + startTime);

        gain.gain.setValueAtTime(0.12, ctx.currentTime + startTime); // Volume level 0.12
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime + startTime);
        osc.stop(ctx.currentTime + startTime + duration);
    },

    drum: function(ctx, startFreq, endFreq, startTime, duration) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle'; // triangle gives a warmer, retro drum sound
        osc.frequency.setValueAtTime(startFreq, ctx.currentTime + startTime);
        osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + startTime + duration);

        gain.gain.setValueAtTime(0.3, ctx.currentTime + startTime); // Volume level 0.3 for better audibility
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime + startTime);
        osc.stop(ctx.currentTime + startTime + duration);
    }
};
