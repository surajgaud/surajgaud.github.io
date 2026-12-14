# The permeable mind

There’s a question I’d like to be able to ask about any chart at work.

*Did people actually stop using this feature, or did we stop counting them?*

I know where I’d start looking. Open the query behind the chart. Find the event it counts. Check the last few changes to the client that emits it. Somewhere in there I’ll probably find a thread where somebody explained why we renamed the event in the first place.

By the time I’ve put all of that into a chat window, I’ve done most of the work. This is what bothers me about calling a model a copilot. Who’s carrying whose bags here?

## A small opening

I use “permeable mind” to describe what I want instead. Some of what I know about a project lives in my head. A lot of it lives in a repository, a dashboard, or a conversation I half remember. I’d like to ask a question in one place and have the relevant bits come through.

There are two separate engineering problems hiding in that sentence.

The first is access. With MCP I can expose a tool that takes a chart ID and returns the query behind it. I can reuse that tool when I switch models. Somebody still has to write it, decide who gets to run it, and give the fields names that make sense outside the team that built the dashboard.

The second is deciding what’s worth bringing back. Say the graph drops on a Tuesday. A search for the current event name might turn up a beautifully written spec from Wednesday. I’d much rather see the diff from Monday that removed the old name.

That’s the part of retrieval I find interesting. A date and a file path can do more for an answer than another ten pages of documentation.

## Show me the join

Suppose the assistant finds that diff. Can it tell me we’ve solved the mystery?

Only if it also checks what the chart does with the new name. Maybe the query already counts both. Maybe the change went out on one platform and the drop is on another. Maybe the release never shipped.

I want the answer to come with a link to the query, a link to the change, and a short account of what’s still unknown. If the model can’t see the release history, it should say so.

I used to think the best version of this would be invisible. I’ve come around a little. I’m happy for the mechanics of opening six tabs to disappear. I still want to see how we got from a dip in a graph to a claim about the people using the product.
