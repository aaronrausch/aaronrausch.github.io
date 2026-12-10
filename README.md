# Dashboard

One page of tiles, one for each classroom tool and game. Each tile has a preview photo, a title, a short description and an **Open** button.

**Use it:** https://aaronrausch.github.io/

## Show, hide or reword a tile

1. Open the dashboard and press the **Manage** button (the sliders, top right).
2. Check or uncheck **Show** on any tile. You can also type over a title or description.
3. Press **Save**. Everyone sees the change about a minute later.

Hidden tiles stay in Manage mode, greyed out, so you can bring them back.

### The first time on a computer

Manage asks for a GitHub key, so that only you can save.

1. Press **Open GitHub's key page**. The name and the permission are filled in for you.
2. Under **Repository access**, choose **Only select repositories** and pick **aaronrausch.github.io**.
3. Press **Generate token**, copy it, and paste it into the dashboard.

The key stays in that browser and can only change the files in this repository. It lasts a year; when it runs out, the dashboard asks for a new one. To remove it from a computer, open Manage and press the crossed-out key.

## Add a tile

Add an entry to `sites.json` and put its preview photo in `images/` (16:9, about 1280 × 720).

```json
{
  "title": "Showdown",
  "kind": "Game",
  "description": "Whole-class review. Pick a heat level, then boards up.",
  "url": "https://aaronrausch.github.io/showdown/",
  "image": "images/showdown.jpg",
  "show": true
}
```

`kind` is `Game` or `Tool`. Tiles appear in the order they are listed.

If the tool has a dark theme, add a second photo for dark mode: `"imageDark": "images/showdown-dark.jpg"`.

## Light and dark

The dashboard follows the computer's light or dark setting. The sun or moon button at the top right switches it, and that browser remembers the choice.

## Files

| File | What it is |
| --- | --- |
| `index.html`, `css/`, `js/` | The page |
| `sites.json` | The list of tiles |
| `images/` | Preview photos |
| `fonts/` | Lexend, under the SIL Open Font License (`fonts/OFL.txt`) |

Nothing here is private: this repository is public, and the page keeps nothing about students.
