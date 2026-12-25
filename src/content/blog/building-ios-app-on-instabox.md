---
title: "Building an iOS app on a cloud Mac with InstaBox"
publishDate: "2026-12-24"
image: "../../assets/blog/building-ios-app-on-instabox-cover.png"
imageAlt: "Cover schematic of a cloud Mac running xcodebuild beside an iPhone Simulator with passing tests on InstaBox"
tags:
  - "iOS"
  - "Xcode"
  - "Cloud"
metaTitle: "Building iOS apps and tests on InstaBox"
metaDescription: "Run Xcode builds and simulator tests on an InstaBox Mac while your own Mac is busy, with a fair comparison of one test on both machines."
---

If you use an AI assistant to write iOS code, your Mac carries the whole loop. Xcode opens, the Simulator boots, the tests run, and the assistant waits. Start a second build and the fans answer first. Moving the build to a cloud Mac gives your laptop back its afternoon.

I'm applying to InstaBox's ambassador programme and have not run this demo. I haven't shipped an iOS app either. The commands below come from the [InstaBox macOS docs](https://instabox.sh/docs/machines/macos) and Apple's Xcode tools, correct on 25 December 2026. Read it as a plan.

## What the demo shows

The demo builds one small iOS app on an InstaBox macOS machine, runs the same simulator test and end-to-end test there as on my own Mac, and compares how long each takes. Same commit, same Xcode version, same test command.

![Build flow: the app is pushed from the laptop to an InstaBox Mac with Xcode preinstalled, xcodebuild runs a simulator test and an end-to-end test in the Simulator, then the results come back to the laptop](../../assets/blog/building-ios-app-on-instabox-flow.png)

The flow has three parts: a Mac kept in the cloud, Xcode installed once, and the app copied up for each test run.

### Rent the Mac and install Xcode

macOS machines are on the Pro plan and higher. One costs $0.50 an hour, with a 24-hour minimum, so the shortest useful lease is $12. The size is fixed at 24 GiB of memory and a 256 GiB disk, included in the price.

```bash
instabox create --name mac-build --template macos --accept-24h-minimum --queue
```

`--queue` waits for a free Mac when none is available. The machine stays stopped and the lease is not billed until a Mac is reserved. A wait can last up to 7 days, and `instabox wait mac-build` follows it.

The machine has the Command Line Tools but not Xcode. Xcode needs an Apple ID to download, so download the Apple silicon `.xip` on your own Mac and never sign in to Apple on the rented machine.

```bash
instabox cp ~/Downloads/Xcode_26.xip mac-build:Xcode_26.xip
instabox ssh mac-build
```

Then in that shell, on the Mac:

```bash
cd /Applications && xip -x ~/Xcode_26.xip && rm ~/Xcode_26.xip
sudo xcode-select -s /Applications/Xcode.app
sudo xcodebuild -license accept
sudo xcodebuild -runFirstLaunch
xcodebuild -downloadPlatform iOS
exit
```

Back on your own Mac, save a snapshot. Every future build machine can start from it, with Xcode and the iOS runtime ready.

```bash
instabox snapshot save mac-build --name mac-xcode
```

### Send the app up and run the tests

Copy the project to the machine and run a unit test target, which exercises the app inside the iOS Simulator:

```bash
instabox push mac-build MyApp --all
instabox ssh mac-build
cd ~/MyApp
time xcodebuild test -project MyApp.xcodeproj -scheme MyApp \
  -destination 'platform=iOS Simulator,name=iPhone 17' \
  -only-testing:MyAppTests
```

The end-to-end test is a UI test target that drives the same app through a real user journey, in the same Simulator:

```bash
time xcodebuild test -project MyApp.xcodeproj -scheme MyApp \
  -destination 'platform=iOS Simulator,name=iPhone 17' \
  -only-testing:MyAppUITests
```

Here `MyApp` is the Xcode project, scheme and test targets in the demo. Swap in yours. If the simulator name doesn't match what is installed, `xcrun simctl list devices available` lists the real names.

### The comparison method

Run both commands on your own Mac from the same commit and the same Xcode version. Write down the `real` time from each `time` line. Then run them on the InstaBox Mac and write those down too.

![Illustrative timeline of the comparison, showing a laptop run blocked by a local build and a cloud Mac run alongside it. The numbers are placeholders, not measurements](../../assets/blog/building-ios-app-on-instabox-timeline.png)

The point isn't which machine is faster in a race. It's how much time your Mac is blocked. On my own Mac the build and the Simulator share the CPU with everything else, so the test stack is long. On the rented one, the only job is the test. The timing records what each wait costs, so I can decide which tests are worth moving.

Don't compare while the laptop is doing something heavy. Use the same power state, on battery or on mains, each time. If the app's end-to-end test calls a backend, point both runs at the same environment or the comparison measures the network.

## Which features matter

The Mac lease is the reason it works for iOS. A Linux machine can compile Swift, but it can't run Xcode or the Simulator, so the macOS type is the one to choose.

The queue keeps you from paying for idle hardware while you wait for a Mac, and the 24-hour minimum fits a build-day pattern: run the tests, look at the numbers, release the machine.

Snapshots turn an hour of Xcode setup into a few seconds of start time. Start new machines from `mac-xcode` and only push the app.

File copying is ordinary. `push` copies the unignored files of the folder; add `--all` when the folder isn't tracked by git, like a fresh project. `pull` brings a test log or `.xcresult` bundle home.

Signing for a real device is out of scope here. The Simulator does not need a certificate or provisioning profile. An Archive for the App Store does, and those credentials belong in your Apple developer account.

## What the reader learns

How to move Xcode and the Simulator to a machine that has nothing else to do. The steps are short enough to copy, and the comparison gives a number for the decision. If the laptop's hour-long build turns into your hour, the $12 minimum for a rented day is easier to justify.

When not to bother matters just as much. If the app builds in two minutes and you're only changing one view, keep it local. If the work has to leave your organisation's control, don't copy repos to a cloud Mac at all. The same check applies as any cloud machine: the code is on someone else's hardware.

I'd use the rented Mac for the slow full test run before a release, and keep the small edit-build loop on the laptop.
