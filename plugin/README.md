# Rounds in IntelliJ IDEA

![A round in the editor: a walk is underlined in red, "Too far: 71 meters in 2 seconds. A person needs about 15." Beside it the page on which a friend hears "Go to C Garage"](../docs/images/plugin.webp)

Somebody saw a round on a stream, and tonight friends should play it. [The website has a page](https://gyulbbe.github.io/202612_cloud9/#/write) for writing it down without any code. Whoever writes code does it in [`rounds/`](../rounds), by the clock of the game, and gets a file that can be reviewed, tested and kept. This plugin helps while they type:

- **What nobody could do is red:** a walk that is too long for its time, more orders than a person can follow, an order while the voice is still busy with the one before. So is a map, a place or an ability that nobody knows. If it looks like a typo, there is a quick fix.
- **An icon beside every seat** opens the page on which that friend will hear their orders, and the voice starts to speak. The icon beside the round shows a code for every friend to scan.
- **Completion** between the quotes offers the maps, the places on this map, and every ability that the voice has words for.

The plugin has no rule of its own. It reads the round out of the file, hands it to [`rehearsal`](../rehearsal), and shows the answer. The same module checks rounds from film, runs on the phones, and stands behind the page on the website.

When it is not sure, it says nothing: a seat with a variable, a loop or a function of your own in it gets no underline and no icon. And it knows no walls. Those come in on the website, where every walk is measured around them.

The voice is for private games in which everybody has agreed to it.

## Try it

```sh
./gradlew -p plugin runIde -PideaHome="<IntelliJ IDEA>"             # a second IDE with the plugin in it: open this repository there
./gradlew -p plugin buildPlugin -PideaHome="<IntelliJ IDEA>"        # a zip in plugin/build/distributions, for Settings | Plugins | ⚙ | Install Plugin from Disk
./gradlew -p plugin test verifyPlugin -PideaHome="<IntelliJ IDEA>"  # the tests, and JetBrains' own check of the plugin
```

`ideaHome` is the folder of an IntelliJ IDEA 2026.1 or 2026.3 installation. Without it, Gradle downloads IntelliJ IDEA 2026.1.3, which is about 1.5 GB. The finished plugin runs in later versions, too, and needs no subscription.

The pages come from [the website](https://gyulbbe.github.io/202612_cloud9/). For your own, change `dejavu.site` in the registry (Help | Find Action | Registry), for example to `http://localhost:5177/`.

This is a Gradle build of its own, so that nobody has to load an IDE to build the website. To work on it in IntelliJ IDEA, click + in the Gradle tool window and choose `plugin/build.gradle.kts`.
