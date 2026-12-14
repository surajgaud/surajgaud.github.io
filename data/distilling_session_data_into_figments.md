# What I want a coding agent to remember

On an ESP32 project I made a small decision about touch input. Apps would poll the controller when they needed a reading. An app that never used touch wouldn’t pay for a single read.

You can see the polling API in the code. Good luck finding the second sentence.

I keep running into this with coding agents. The next session opens the repo, looks around, and quite reasonably suggests the thing we spent half an hour talking ourselves out of yesterday.

I tried Claude Code’s `/insights`. It told me about my habits. I wanted to know why we’d picked polling.

## A figment

I wrote a little Python program called Figment. It takes a finished Claude Code transcript and asks Haiku to leave a note for the next session. The note has to fit in fewer than 45 lines.

The headings are **Did**, **Decisions**, **Standouts**, **Dropped**, and **Open threads**. The one instruction I’d keep if I had to throw away the rest is to include the alternative we rejected and why.

The ESP32 note also said the calibration values were guesses until somebody pressed the actual panel. And the display might have its color bytes swapped.

That’s a pretty good place to pick up a project. Find the board. Press the screen. Check the colors.

## When the note gets written

I’d like to say the note is waiting the moment you open the next session. The timing is a little messier.

```text
SessionEnd     Append the transcript path to a queue.
SessionStart   Read the last three notes for this project.
               Start a background worker to drain the queue.
```

The end hook runs just when I’m likely to close the laptop. I don’t want a network call in there. So the worker runs at startup, after the existing notes have been read. If I close one session and immediately open another, **the session I just finished can be missing**. Its note will be there for a later start if the worker succeeds.

It’s a trade I can live with. If I’m handing off something urgent, I write it down myself.

I skip sessions with fewer than ten real messages, drop subagent chatter, trim tool output, and keep the tail of long conversations. Failed jobs go back on the queue. After five failures they go into a separate file for inspection.

## The time the summarizer joined in

I ran a backfill against old transcripts. On a 309-message session, Haiku answered the last request in the transcript.

I’d kept the beginning of the conversation when I truncated it. From the model’s point of view I’d handed it a perfectly good question and cut off the answer. Then my script wrote its reply straight to disk as a project note.

I changed the truncation and added a check. If the output doesn’t start with `## Did`, reject it and let the worker retry. That catches this particular failure. A note can still have five immaculate headings and be wrong.

## Did it earn its keep?

When I sat down to write this post, two notes about this site came along for the ride. One said that the last time an article didn’t show up, we’d forgotten to add it to the journal.

That’s the sort of memory I want. A detail too small to put in a project handbook and annoying enough to lose an afternoon to twice.

Figment is one Python file, standard library only. The notes are Markdown. I can open them, fix a bad one, or delete the whole directory. If I keep having to explain the touch controller, I’ll delete the script too.
