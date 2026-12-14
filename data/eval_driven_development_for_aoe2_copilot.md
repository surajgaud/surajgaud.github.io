# Teaching a game coach when to shut up

> 500 food banked. Click Feudal Age now.

I built a voice coach for Age of Empires II. That line is a decent example of what I wanted it to say. It’s also a good example of why I leave the language model off for the first twelve minutes.

If you’re following a build order, you’ve met the prerequisites, and you’ve got the food, I can tell you it’s time to click up with a few lines of code. By the time a model finishes explaining the merits of advancing, you may have spent the food.

The original bet was that a beginner could get a long way just by keeping villagers in production and spending resources on time. I had 800–1000 Elo in mind. That’s a goal. I don’t have a set of player results to back it up.

## Who gets the microphone?

Every couple of seconds the program reads parts of the HUD with OCR. It gets food, wood, gold, stone, the age and the clock. From those readings I can track how long a pile of wood has been sitting there. I can’t reliably tell you *why* it’s there. You might be saving for something.

<a class="plate" href="../data/coaching-pipeline.svg"><img src="../data/coaching-pipeline.svg" alt="Screen readings feed a rules engine and an occasional model call. Both share one voice."></a>

The rules handle the build order and the time-sensitive reminders. The advisor gets the fuzzier questions, like what a player could do with all that wood given the matchup.

They share a voice. An alarm gets priority and the advisor has to wait ten seconds before speaking again. I also pass the last few callouts into the prompt. Hearing the same advice twice is especially annoying when you’re already trying to follow it.

## An hour is a long time to leave a model running

One screenshot every five seconds would be 720 images in an hour. The actual coach sends the model a small block of computed facts and three samples of the economy.

<a class="plate" href="../data/one-hour-timeline.svg"><img src="../data/one-hour-timeline.svg" alt="Illustrative hour of play. The scripted opening uses only alarms. Later the advisor speaks occasionally."></a>

After the scripted opening I allow at most one call every thirty seconds. If the economy looks about the same, I skip it. The civilization notes stay at the front of the prompt so the provider can cache them. I cap the response at 120 tokens. I’m aiming for a sentence or two.

There’s an obvious hole in using the economy as a trigger. A lot can happen on the map while those numbers barely move. The coach is much better at noticing money sitting in the bank than a fight going badly.

## The most useful feature is replay

I used to launch a match and play badly on purpose to see whether a prompt change helped. Now I can play badly once.

The recorder saves a frame for each cycle alongside what the program thought it saw.

```text
data/sessions/20260701-174228/
├─ manifest.json    readings, phase, timings
└─ frames/          one capture per cycle
```

I can feed the recording back through the pipeline without opening the game. That makes it easy to compare two versions. It took me a little longer to appreciate what that comparison *doesn’t* tell me.

Suppose the HUD shows 1080 and OCR reads 1030. I rerun it tomorrow and get 1030 again. Perfect agreement. Still wrong.

Here’s where the testing stood when I wrote this.

| Question | How I check it | Status |
| --- | --- | --- |
| Did the alarm fire on time? | Unit tests for metrics and rules | 29 tests |
| Did OCR read the right number? | Compare against frames I’ve labeled by hand | Recorder works. Fixture set pending |
| Was the advice worth hearing? | Compare a model judge with human ratings on the same replays | Early scaffolding |

I want to run that last check nightly and track latency and cost alongside the scores. A judge that likes a well-written explanation more than a timely three-word reminder could make this thing worse.

The [coach on GitHub](https://github.com/surajgaud/aoe2_copilot) has hand-tuned openings for six civilizations. You can tell it the opponent’s civilization at the start. The test I keep coming back to is whether I’d leave the sound on for a second game.
