# What I keep after a browser debugging session

“Save changes” is gray. Is it disabled, is the text hard to read, or did the request finish and leave the form stuck?

I’d reach for three different parts of Chrome DevTools to answer that. When I’m working with a coding agent, I’d like it to be able to do the same thing before it starts editing CSS.

I use [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) to look around the page I have open. I also keep [Playwright MCP](https://github.com/microsoft/playwright-mcp) available so the agent can walk through a flow. Once I know how to reproduce the bug, I want a small Playwright test I can run without either server.

## Start with the button

Here’s the kind of request I’d give the agent.

> Open the profile form at 390 pixels wide. Change the display name. Before you touch the code, tell me when Save becomes enabled and what comes back from the server when you click it.

I start with a snapshot of the accessibility tree. It gives me the button’s role, name and state. If it’s enabled but *looks* disabled, that’s when I want a screenshot and the CSS rules that won. If the click works but nothing changes, I want the network log.

A snapshot gives the agent a short ID for clicking the button. I take a fresh snapshot when the form rerenders. I’ve got no use for that ID once the session ends.

## Two windows can get confusing

I usually give each server an isolated profile. It’s convenient until I’m looking at a signed-in tab in one window and the agent is helpfully debugging the login page in the other.

<details><summary>My starting configuration</summary>

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest", "--isolated"]
    },
    "chrome-devtools": {
      "command": "npx",
      "args": ["-y", "chrome-devtools-mcp@latest", "--isolated"]
    }
  }
}
```

</details>

When we need to see the same request, I start a separate Chrome profile and point both clients at it. Here’s the command on a machine where `chrome` is on the path.

```sh
chrome --remote-debugging-port=9222 --user-data-dir="$HOME/.chrome-mcp"
```

I replace `--isolated` in the [Playwright arguments](https://github.com/microsoft/playwright-mcp#configuration) with `--cdp-endpoint=http://127.0.0.1:9222`. In the [DevTools arguments](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/configuration.md) I use `--browser-url=http://127.0.0.1:9222`.

Now both can see the same tabs. I let one drive at a time. Otherwise a perfectly reasonable navigation from one can wipe out the state the other was investigating.

## What goes into git

Say the PUT fails and the app quietly throws away the edit. Clicking Save again won’t reproduce that reliably if the API’s healthy. So I make the failure part of the test.

```ts
import { expect, test } from '@playwright/test'

test('a failed save keeps my edit', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('**/api/profile', route =>
    route.request().method() === 'PUT'
      ? route.fulfill({ status: 500, body: '' })
      : route.continue()
  )
  await page.goto('/profile')

  const name = page.getByRole('textbox', { name: 'Display name' })
  const save = page.getByRole('button', { name: 'Save changes' })
  await name.fill('Suraj G.')
  await expect(save).toBeEnabled()
  await save.click()
  await expect(page.getByRole('alert')).toContainText('Try again')
  await expect(name).toHaveValue('Suraj G.')
})
```

This example assumes a signed-in test user with a different starting name, a configured base URL, and a form that uses those labels. The route intercepts only the PUT. If I also break the GET that loads the profile, I’ll spend the afternoon debugging my test.

That last assertion is the one I really want. If I’ve typed a long edit and the server hiccups, I can live with an error message. Don’t make me type it all again.
