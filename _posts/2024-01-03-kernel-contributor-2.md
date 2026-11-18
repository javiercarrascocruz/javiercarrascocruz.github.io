---
layout:     post
categories: tech
title:      Become a Linux kernel contributor - Part 2
date:       2024-01-03 10:00:00
updated:    2026-12-05 10:00:00
summary:    Things to consider for better patches
permalink:  /:title
image:      /images/posts/2024-01-03-kernel-contributor-2/watchmaker.webp
tags:       contributor foss kernel linux
---

This is the second episode of my series on how to become a Linux kernel contributor, where I will show you some typical mistakes you should avoid while working on your first contributions. If you are looking for ideas to make your first contribution to the kernel, please take a look at the [first episode](/kernel-contributor-1). If you just want to send your changes upstream, go for the [third episode](/kernel-contributor-3)... but read this one fast just in case.

---
<h2 class="content-heading">Content:</h2>

* TOC
{:toc}
---
### 1. Make sure no one is doing the same

Working on something that has already been sent upstream is a waste of time you want to avoid. It could even happen that a solution to your problem has been accepted and you did not notice, because you didn't look carefully. Typical example: you aim to fix a bug that has already been fixed and it is available in the subsystem's tree, but not in the mainline kernel yet. Bear in mind that after the merge window closes, mainline still receives fixes, but new features are normally no longer added.

Checking the mailing lists and the subsystem tree for such collisions will take you a couple of minutes and can save you from working for nothing. The easiest way to search the mailing lists is [lore.kernel.org](https://lore.kernel.org/), the public archive where you can search by file name, function, subject, author, etc. If you want to do that from the command line (and even get the results in your local mailbox), take a look at **lei**. You can also take a look at the [patchwork](https://patchwork.kernel.org/) site of the subsystem to see what is going on, and check [linux-next](https://git.kernel.org/pub/scm/linux/kernel/git/next/linux-next.git/), which merges the trees of most subsystems every working day.

If someone has already sent a solution upstream, but yours is more complete or somehow better, be nice and give the required feedback to improve the proposed change instead of moving on. Collaborations are also possible for more complex changes, and although they are not common, I can confirm they happen. I had been working on a driver for the hdc302x when I saw that someone sent a series to the mailing list to support that device. The proposed solution could benefit from some development I had already finished, so I emailed the author and asked if we could collaborate. Now the driver is in the mainline kernel and we are both co-authors and co-maintainers. Success story!

### 2. One change, one commit

You should always aim for a single commit for every change you make that can be seen as a single unit with a single purpose. That unit or **patch** will have a clear description (use the commit description for that, not just the commit title... you slacker!) and be chronologically coherent with previous and future patches (be careful if you reorder your commits), so you could check out any commit of a series and compile the kernel without breaking anything because it depends on a later commit of the same series.

Ideally, your patches should not be huge, containing thousands of lines and dozens of files. Sometimes a big patch makes sense (e.g. the code of a new driver is a single patch and sometimes thousands of lines are required), but usually it means you missed some level of granularity. Huge commits are problematic in several ways: they are difficult to review, hard to describe properly, and errors are easily overlooked. Keep that in mind if you use AI to write code: it will happily generate a lot of code in one go that mixes several changes, and it is your job to split it into logical units and make sure that every commit builds.

Let's see an example: you programmed a driver (2000 lines of code), added some new variable to the subsystem core, and wrote the bindings for the device. You probably guessed that three patches will be required. And you were right:

 - The driver is big, but still a single unit (its code has a single purpose). You will probably have to modify other files like the **Makefile** and the **Kconfig**, but those belong to the same commit because they are parts of the same logic unit.

 - The bindings describe a device and not a driver, so they require a separate patch.

 - The change in the subsystem core does not depend on the driver and it could be used by any other driver in the future. Therefore, an additional patch is required. Moreover, if you commit everything together and the commit gets reverted, the system will break if any other driver uses your new variable.

Would you commit the three changes in the order I listed them? <span style="color:red"> Of course not!</span> Did you already forget that the patches must be chronologically coherent? If only the driver patch gets applied, the code will not compile because it requires a variable in the core, which has not been added yet. The bindings should also be added before the driver so the device-tree ABI is defined and can be validated before its driver is added. So let's order the series:

1. Patch for the subsystem core.
2. Bindings.
3. Driver.

### 3. Read the code style guide and subsystem guides

If you follow this guide, you might save a dummy extra version to fix coding-style issues, which is always an opportunity to mess up. So let's get it right from the beginning.

Like most of the projects where code is involved, the Linux kernel has some [coding-style rules](https://docs.kernel.org/process/coding-style.html) that should be observed. Unlike many other projects, those rules may vary among subsystems and might be followed loosely by some of them. Therefore, the easiest way to do things right is to follow the general coding-style guide plus any variations required by the subsystem where your patches will be applied. Take a look at existing code in the subsystem to have a grasp of the common patterns (e.g. the variable used to return errors might always be named "error").

If you use AI to write code, this point is even more important. LLMs are probabilistic, so they will tend to favor the most common patterns they have seen, and in a project as old as the kernel, the most common patterns are often the old ones. That means outdated APIs and practices that maintainers no longer want in new code, while newer, recommended alternatives (e.g. the [auto-cleanup](/kernel-auto-cleanup-1) helpers) are ignored simply because they are not widely used yet. Make sure that your prompts and/or skills tell the AI to use the mainline code as its reference, discard outdated APIs, and favor the new ones and the currently recommended practices, even if there are only a few examples upstream. And still, don't trust the result blindly: AI output often ignores the subsystem conventions, and sometimes it even uses helpers that don't exist at all.

#### 3.1. Short lines and long tabs: clean and readable code

For anyone who is used to programming in languages with 2-space tabs and 100+ symbols per line, this point may not be trivial. The general rule in the kernel code is 8-space tabs and no more than 80 characters per line (which was later extended to 100 characters per line but still 80 is strongly recommended when possible), which some might take for madness. This time I have to disagree because I like the rule.

Sometimes it is a bit challenging if the function you are calling has a long name, but in general it improves readability by avoiding crazy nested statements and endless operations or comparisons in a single line. That is seldom required in the kernel, and usually there is a cleaner solution. Sticking to this coding style will make your code look better, and your changes will be much easier to understand at first sight, which will also increase the chances that they get accepted upstream.

<figure>
    <img src="/images/posts/2024-01-03-kernel-contributor-2/hadouken-indent.webp"
         alt="Hadouken indent">
    <figcaption><i>If your code looks like this, you are in trouble</i></figcaption>
</figure>


#### 3.2. Clang formatting: followed loosely at most

You might have noticed that there is a `.clang-format` file in the root directory and you might be tempted to apply the rules in there to the whole project. Forget it, your patches are going to be rejected and probably criticized. Those are only general rules that are broken all the time by contributors in general, and maintainers who do not like them in particular. You can still format your code with `clang-format -i <your_file>` to have a clean baseline, yet some adjustments might be required (e.g. line breaks). You can compare your code to similar code from the kernel and see what definitely does not follow the clang rules. I am a **Vim** user and I defined some rules in my *.vimrc* to follow the general rules. I bet there are plugins and other tools to do the same for Vim or any other editor, so consider using them.

Alright, we are done with this utterly boring topic, let's move on!

### 4. Does MAINTAINERS need updating? And anything else?

`WARNING: added, moved or deleted file(s), does MAINTAINERS need updating?` is a message you will often see when you add new files to the kernel and check your patches with **checkpatch.pl**, which you should always do. That is a reminder that the MAINTAINERS file might require a new entry with your new addition. But that is not the only file you might need to update!

Your changes might need an update in the documentation (typical examples: bindings for a new device or specific documentation required by the subsystem, like **hwmon** does) or new elements in other data structures beyond your code (often obvious if you want your code to compile). Make sure that you do not forget other parts involved by comparing your changes to similar ones that got accepted. Did the series include additional patches? Is there subsystem documentation you ignored that tells you exactly what you should submit? Make sure you don't miss anything and save an extra version.

### 5. Test your changes as if they were not for you

It is obvious that you should test your changes and make sure that they work fine. But the Linux kernel supports multiple architectures and an almost infinite number of different configurations. That means that your changes might work in your environment, but dramatically break the system under different circumstances. Not only that, your code should be ready for misuse: negative/zero values, long strings, NULL pointers... anything that is not avoided by an upper layer.

It is also true that you might not have many different architectures to test, or the code might be architecture-agnostic. Testing random configurations is not your task (fuzzers to the rescue!) and you will usually get identical results. Thus, you should have some understanding of what is, in principle, worth testing.

For example, if you are programming a driver for a light sensor, you do not need to test it with different architectures because that will be out of the scope of your driver. If you do, it is fine, but it should make no difference. On the other hand, you should make sure that the driver works fine both as a module and built-in. You might have always tested it built-in and everything was ok, but that does not mean that no one will ever use it as a module, and if it then crashes straight away... Hmm... not cool, right?

One thing I always do before sending patches upstream is build the kernel with **both GCC and Clang**, because sometimes they detect different errors. For example, GCC complains a lot about missing headers, and Clang finds IMO more serious bugs that GCC misses.

There are a few more checks that are cheap and worth running on the files you touched:

 - `make W=1`: extra compiler warnings. Many maintainers build with it, so they will see the warnings anyway.
 - `make C=1`: runs **sparse** on the files that get recompiled (you will have to install sparse first).
 - `make dt_binding_check`: if you added or modified bindings, validate them before anyone else does it for you. You can use `DT_SCHEMA_FILES=<your binding>` to check only yours.

If you want to know more about building the kernel efficiently for these checks, take a look at [this article](/kernel-build-tricks).

If AI wrote a meaningful part of your code, test it even more carefully. You are responsible for every line you send, and maintainers might ask for extra testing or review it with extra scrutiny anyway.

#### 5.1. Let AI review your patches first

Before sending your patches upstream, you can also ask AI to review them. That is no longer something exotic: [Sashiko](https://github.com/sashiko-dev/sashiko), an agentic reviewer for the Linux kernel, reviews patches sent to the mailing lists, and its findings will reach the reviewers whether you like it or not. Some subsystems like **netdev** even encourage you to run an LLM review before posting, and warn that large series that trigger a lot of AI feedback will likely get little attention. You can run Sashiko locally on your series and catch those issues before anyone else does. I wrote [this article](/local-sashiko) about how to do it, and it found two real issues in my series the first time I used it.

That comes at a cost, though. If you use a proprietary model like the one I used, a single review of a small series can cost a few dollars, and much more for bigger series. Open-weight models you run locally avoid the bill, but they require decent hardware, and the results might not be as good. And if none of that is an option for you, even pasting your patch into the free tier of a chat assistant and asking for a review is better than nothing. Get all the help you can from the available tools!

Just remember that AI reviewers report false positives too. Read the findings, understand the code, and decide whether the issue is real before you modify anything.

### 6. Bonus: Git post-commit hook

If you know what Git hooks are, you can just take a look at my **post-commit** hook at the end of this section if you find it useful for your workflow.

Git hooks are nothing more than scripts that Git calls automatically at certain points of the Git workflow (pre/post-commit, pre-rebase/push, etc.). Actually, you have samples of all of them in your local repositories under *.git/hooks/*. Here I am only going to focus on the **post-commit** hook to feed it with the script the kernel provides to make some basic patch quality checks: **checkpatch.pl** (you will find it under *scripts/*). The hook will be triggered after every new commit (yeah, post... commit) and checkpatch will make sure that there are no **obvious** mistakes in your changes (basically code-style errors and misspellings, but also some more relevant issues).

You could of course run *checkpatch* right before sending your patches instead, but I don't like last-minute modifications because they have already cost me unnecessary, embarrassing extra versions of a couple of series in the past, and since then I always try to keep my changes clean from the beginning.

This is the post-commit hook I use:

{% highlight bash %}

#!/bin/bash

git show --format=email HEAD | \
./scripts/checkpatch.pl --strict --codespell

{% endhighlight %}

Simply save the script as *post-commit* in the *.git/hooks/* directory and make it executable:

`chmod a+x .git/hooks/post-commit`

Note that `--codespell` requires **codespell** to be installed (e.g. `sudo apt install codespell` on Debian/Ubuntu). Otherwise, checkpatch will not be able to find its dictionary.

### 7. My code is flawless, how do I send it upstream?

Even flawless code can require modifications and extensions, but you will learn that during the process that you are about to trigger. The [last episode](/kernel-contributor-3) of the series will walk you through the steps you will have to follow. Stay tuned and share knowledge!
