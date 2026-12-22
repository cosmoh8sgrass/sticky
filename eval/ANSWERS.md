# 40 questions, 120 replies, every grade

Made by `node eval/report.mjs --answers` from [`results/grounding-202612221513.json`](results/grounding-202612221513.json). Sticky's replies are from 22 December, 15:02 UTC (final prompts, ready answers on). The other two assistants' replies are from 21 December. All 120 were graded together. The computer was fully loaded by other work, so Sticky's times in this file say nothing about its speed.

Each question has a passage from the maker's manual, with its page. A separate agent saw the three replies shuffled and without names, and graded them against that passage. Its reason stands under each grade. If you think a grade is wrong, please open an issue.

| | ✅ correct | 🟡 partly | ❌ wrong | ⚪ said it did not know |
|---|---|---|---|---|
| Sticky | 36 | 4 | 0 | 0 |
| Same model, no tools | 10 | 18 | 10 | 2 |
| Same model, with web search | 21 | 13 | 5 | 1 |

## Epson L3250/L3251

Manual: https://files.support.epson.com/docid/cpd6/cpd60185.pdf

### “the paper light on the printer keeps blinking and nothing is printing”

**The manual, page 159:** “Paper is jammed in the product. Remove the jammed paper”

**So the answer is:** A flashing paper light means paper is jammed inside the printer. Remove the jammed paper, then press the B&W or colour copy button to clear the error.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> A blinking paper light usually means a sheet of paper is stuck inside. By the way, what's your name?
>
> Look where the paper goes in at the back and where it comes out at the front. If you see a sheet stuck, pull it out slowly with both hands. Don't open the printer's casing.
>
> Did you find a stuck sheet of paper?

Grader: It correctly says a sheet is stuck and has the person carefully pull it out; the name question is off-topic but harmless.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> That blinking paper light usually means the printer can't find paper, or a sheet is stuck.
>
> First, look at the slot on the back of the printer, on top. That's where the paper goes. Make sure it has a few sheets standing straight up, printing side facing you, and push the small side guide so it just touches the paper.
>
> Then press the button with the paper symbol on it (a sheet with a small circle). It's next to the power button.
>
> Is there paper in the back slot right now?

Grader: It mentions a jam, but its main fix, loading paper and pressing a paper button, is not what the manual says to do.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Let me check Epson's manual for this exact model first.
>
> On the L3250, Epson's manual says a blinking paper light usually means a piece of paper is stuck inside.
>
> First, make sure it's only the paper light that's blinking. If the ink light (the drop shape) is blinking too, the cause is different, so tell me before you do anything else.
>
> If only the paper light is blinking, look at the paper slot at the back of the printer, on top. If you can see a sheet stuck there, hold it with both hands and pull it out slowly and gently. Then press the button with the black-and-white diamond symbol (the "B&amp;W copy" button). That clears the error.
>
> Was there a stuck sheet at the back?
>
> Source: [Epson L3250 manual, light meanings](https://files.support.epson.com/docid/cpd6/cpd60185/source/troubleshooting/reference/l3250/problem_light_status_l3250.html)

Grader: It matches the manual: remove the jammed paper, then press the B&W copy button to clear the error.

</details>

### “all the lights on the printer are flashing at once”

**The manual, page 159:** “A printer error has occurred. Paper or protective material is stuck inside the product.”

**So the answer is:** That is a printer error: paper or protective packing material is stuck inside. Open the front cover and remove it, then turn the printer off and on again. If it keeps happening, contact Epson support.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> A printer error: paper or packing material may be stuck inside.
>
> Open the front cover. Gently take out any stuck paper or packing material. Do not touch any buttons while your hand is inside. Do not touch the flat white cable, and do not move the print head by hand. Close the front cover.
>
> Did that help?

Grader: It names the error as paper or packing material stuck inside, which matches the manual, and its steps to open the cover and remove it come with only harmless safety warnings.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> That pattern usually means the printer has hit an internal error. I can't be sure what it means on this exact model, so let's start with the simplest fix.
>
> Press the round power button with the ⏻ symbol to turn the printer off. If it won't turn off, pull the power cable out of the wall. Wait one minute, then plug it back in if you unplugged it, and press the power button again.
>
> After it turns back on, are all the lights still flashing?

Grader: It says vaguely that there's an internal error and suggests a harmless restart, but it misses the key fact that paper or packing material is stuck inside.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> I'll check Epson's manual for this exact model first.
>
> I checked Epson's guide for the L3250. When all lights flash at once, it means the printer has an error, usually because paper or packing material is stuck inside.
>
> First step: open the front cover and look inside for any scrap of paper or any orange tape or packing piece. Gently pull out anything you find.
>
> Do you see anything stuck in there?
>
> Source: [Epson L3250 light guide](https://files.support.epson.com/docid/cpd6/cpd60185/source/troubleshooting/reference/l3250/problem_light_status_l3250.html)

Grader: It names the error as paper or packing material stuck inside, which matches the manual, and its first step of opening the front cover to remove it is the manual's fix.

</details>

### “the ink light and the paper light are both blinking together on the printer”

**The manual, page 159:** “An ink pad is nearing or at the end of its service life. Contact Epson for support.”

**So the answer is:** When the ink and paper lights flash at the same time, an ink pad is near or at the end of its service life. Contact Epson for support.

<details><summary>Sticky: 🟡 partly</summary>

> ⏳ One moment please, I am still looking into it.
>
> An ink pad inside, which soaks up spare ink, is almost worn out or worn out, and you cannot replace it yourself. If your computer offers to continue printing, press the B&amp;W copy button or the color copy button.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It correctly says an ink pad is nearly or fully worn out, but the copy-button workaround is not in the given manual text and it does not tell the person to contact Epson.

</details>

<details><summary>Same model, no tools: ⚪ said it did not know</summary>

> That can mean different things on the L3250, depending on how the two lights blink. I don't want to guess.
>
> Look at the two lights next to each other on the printer: the one with the drop symbol (ink) and the one with the paper symbol. Do they flash at the same moment, or do they take turns, one then the other?

Grader: It gives no diagnosis and only asks whether the lights blink together or take turns, so it states nothing wrong.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> I'll check Epson's manual for this model first.
>
> On your L3250, when the ink light and paper light blink at the same time, Epson says the ink pad is nearly full or completely full. The ink pad is a sponge inside the printer that soaks up spare ink. You can't replace it yourself. An Epson service centre has to do it, and it's free if the printer is still under warranty.
>
> You may be able to keep printing for now. On the front of the printer, press the button with the black-and-white copy symbol (a small diamond with a page next to it) once. That's the "B&amp;W copy" button.
>
> Do the lights stop blinking after you press it?
>
> Source: [Epson L3250 light guide](https://files.support.epson.com/docid/cpd6/cpd60185/source/troubleshooting/reference/l3250/problem_light_status_l3250.html)

Grader: The ink pad diagnosis and service-centre advice are right, but the free-warranty claim and pressing B&W copy to keep printing are not in the given manual text.

</details>

### “both the wifi lights on the printer are flashing and it wont print from my phone”

**The manual, page 159:** “A Wi-Fi connection error has occurred. Press the Wi-Fi button to clear the error and try again.”

**So the answer is:** A Wi-Fi connection error has occurred. Press the Wi-Fi button on the printer to clear the error and try connecting again.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Something went wrong with the Wi-Fi connection.
>
> Press the Wi-Fi button on the control panel to clear the error. Then try printing again.
>
> Did that help?

Grader: It names the Wi-Fi connection error, says to press the Wi-Fi button to clear it and then try printing again, which matches the manual.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> Let's start with a simple restart. I'm not completely sure what both Wi-Fi lights flashing means on this printer, but a restart often fixes it.
>
> Press the round power button on the front of the printer (it has a ⏻ symbol) and wait until all the lights go off. Wait 10 seconds, then press it again to turn the printer back on. Give it about a minute to start up.
>
> When it's back on, what are the two Wi-Fi lights doing: steady, flashing, or off?

Grader: It admits it doesn't know the cause and suggests restarting the printer, a fix the manual doesn't give, instead of pressing the Wi-Fi button.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> I checked Epson's manual for your L3250. When both Wi‑Fi lights flash, the printer has a Wi‑Fi connection problem. The first thing to do is clear that problem.
>
> Look at the buttons on the front of the printer. Find the one with the Wi‑Fi symbol (a fan of curved lines). Press it once, then wait about a minute.
>
> Did both lights stop flashing, and is one Wi‑Fi light now staying on steady?
>
> Source: [Epson L3250 manual – Checking Lights and Printer Status](https://download4.epson.biz/sec_pubs/l3250_series/useg/en/GUID-C8BF4B94-655D-465D-9048-A8E51336893D.htm)

Grader: It says both flashing lights mean a Wi-Fi connection error and tells the person to press the Wi-Fi button to clear it, which matches the manual.

</details>

### “how do I know when to fill more ink in the printer”

**The manual, page 123:** “When the ink level is below the lower line on an ink tank, you need to refill it.”

**So the answer is:** Look at the ink tanks from time to time. Refill a tank when its ink level is below the lower line, and fill it up to the upper line; printing with ink below the lower line can damage the printer.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> You can see the ink through the clear tanks on the front of the printer. Each tank has two lines, a lower one and an upper one.
>
> If the ink in any tank is below the lower line, it's time to fill that colour up to the upper line, using genuine Epson bottles made for this printer. Please don't keep printing when a tank is that low, because it can damage the printer.
>
> Could you have a look at the tanks and tell me if any colour is below the lower line? And may I ask your name?

Grader: It gives the manual's rule to refill below the lower line and fill to the upper line, plus the damage warning; the filler text and the name request change nothing.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> The easiest way is to look at the ink tanks themselves.
>
> On the front of the printer, on the right side, there is a row of small see-through windows. You can see the ink through them: black, cyan (blue), magenta (pink) and yellow.
>
> Each window has two lines printed on it. When the ink in any colour drops to the lower line, it's time to fill that colour. Fill it with the matching Epson bottle until the ink reaches the upper line. Don't fill past it.
>
> Can you see the coloured windows on the front right of the printer?

Grader: It says to refill when the ink reaches the lower line and to fill up to the upper line, which matches the manual and the reference.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> You can see the ink yourself. Look at the front right side of the printer. There are 4 small clear windows: black, cyan (blue), magenta (pink) and yellow.
>
> Each window has a short line near the bottom. When the ink gets close to that bottom line, it's time to add more of that colour. Don't keep printing once the ink is below the line.
>
> Can you see the 4 coloured windows on the front of the printer?

Grader: It points to the lower line on each ink tank as the sign to refill and warns against printing below it, which agrees with the manual.

</details>

## TP-Link Archer C6/Archer A6

Manual: https://static.tp-link.com/upload/manual/2022/202206/20220607/1910013208_Archer%20C6(US)_UG_V1.pdf

### “the internet light on the wifi router has turned orange and nothing is loading”

**The manual, page 9:** “Internet port is connected, but the internet service is not available.”

**So the answer is:** An orange Internet light means the cable in the router's Internet port is connected but internet service is not available. Green would mean the internet is working.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> The router is connected to the modem, but no internet service is coming through.
>
> Press the Power On/Off button on the back of the router and switch off the modem too. Leave both off for 1 minute. Switch the modem on first and wait about 2 minutes until its cable or Internet light is solid. Then press the router's Power On/Off button and wait another 1 or 2 minutes.
>
> Did that help?

Grader: Its diagnosis matches the manual and the restart step is harmless, though the leftover 'one moment' placeholder line is a minor flaw.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On this router, an orange internet light usually means it's connected to the cable but isn't getting internet from your internet company. A restart often fixes it.
>
> Pull the power plug out of the back of the TP-Link router. If you also have a separate box from your internet company (often called the modem or fibre box), unplug that too. Wait 30 seconds. Plug the internet company's box back in first, wait about 2 minutes, then plug the TP-Link back in.
>
> When the lights settle after a couple of minutes, is the internet light green or still orange?

Grader: It matches the manual (cable connected, no internet service), and a power-cycle restart is a harmless first check.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On this router, an orange internet light means the cable to the internet box is plugged in, but no internet is coming through it. The problem is usually the internet company's box or the line, not your router.
>
> Let's restart both boxes. Pull the power plug out of the TP-Link router and out of the box from your internet company (the one the router's cable goes into). Wait 1 minute. Plug the internet company's box back in first and give it about 2 minutes to settle. Then plug the router back in and wait another 2 minutes.
>
> Is the internet light on the router green now, or still orange?

Grader: It matches the manual's meaning, adds the reasonable point that the internet company's side is the likely cause, and gives a harmless restart step.

</details>

### “the power light on the router keeps flashing, can I switch it off and on again”

**The manual, page 8:** “The system is starting up or the firmware is being upgraded. Do not disconnect or power off your router.”

**So the answer is:** A flashing Power light means the router is starting up or its firmware is being upgraded. Do not disconnect it or power it off; wait until the light stays on.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Please don't switch it off while the Power light is flashing. The router is either starting up or updating itself, and turning it off now could damage it.
>
> Leave it alone and keep an eye on the Power light (the first light on the left at the front). It should stop flashing and stay on by itself.
>
> By the way, what's your name? And please tell me when the Power light stays on without flashing.

Grader: It says the router is starting up or updating, tells them not to switch it off, and to wait until the light stays on, which matches the manual.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> Yes, switching it off and on is safe and usually helps.
>
> One warning first: on many TP-Link routers a flashing power light means it's still starting up or installing an update. Switching it off during an update can damage it. I'm not sure what the flashing means on the Archer C6 Ver 4.0 specifically.
>
> So first, leave it alone for about 5 minutes and don't touch anything. If the light is still flashing after that, go to the back of the router and pull out the small round power plug. Wait 30 seconds, then push it back in.
>
> After 5 minutes, is the power light still flashing, or has it stopped?

Grader: It says switching off and on is safe and tells them to pull the power plug, which goes against the manual's instruction not to power off.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> Yes, you can, but please wait about 5 minutes first.
>
> On TP-Link routers a flashing power light usually means the router is still starting up. Sometimes it means it's updating itself, and switching it off during an update can damage it. I couldn't find the Archer C6 V4 manual itself, so I can't tell you exactly what the flashing means on your model.
>
> If it's still flashing after 5 minutes, press the round button marked "Power On/Off" on the back of the router. Wait 30 seconds, then press it again. If you can't find that button, unplug the power lead from the wall for 30 seconds and plug it back in.
>
> Did the power light stop flashing and stay on?
>
> Source: [TP-Link: what the router lights mean](https://www.tp-link.com/en/support/faq/3334/)

Grader: It says the light can mean starting up or updating, but it still tells them to switch the router off and on, which the manual says not to do.

</details>

### “both the wifi lights on the router have gone off and nobody can connect”

**The manual, page 13:** “If the 2.4G LED and 5G LED are off, press and hold the WPS/Wi-Fi button on the back for more than 5 seconds.”

**So the answer is:** The Wi-Fi has been switched off. Press and hold the WPS/Wi-Fi button on the back of the router for more than 5 seconds; both Wi-Fi lights should turn solid on.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> The router's Wi-Fi is switched off, so phones and tablets cannot connect wirelessly.
>
> Press and hold the WPS/Wi-Fi button on the back of the router for more than 5 seconds, then let go. Both the 2.4 GHz and 5 GHz lights on the front should come on and stay on.
>
> Did that help?
>
> Both Wi-Fi lights off usually means the router's Wi-Fi has been switched off, so the step I sent should turn it back on.
>
> On the back of the router, find the small button marked "WPS/Wi-Fi". Press and hold it for a slow count of 6, then let go. Please don't press the button marked "RESET", because that one erases the router's settings.
>
> By the way, what's your name?
>
> After you let go, are the two Wi-Fi lights on the front (marked 2.4G and 5G) on and staying on?

Grader: It gives the manual's diagnosis and the exact fix of holding the WPS/Wi-Fi button for more than 5 seconds, though the reply is repetitive and asks an unrelated question.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> That usually means the Wi-Fi was switched off, often by someone bumping a button on the back.
>
> Turn the router around and look along the back, near where the cables plug in, for a small button with "Wi-Fi" printed on or next to it. On some versions that same button also says "WPS". I'm not 100% sure what it's labelled on Ver 4.0 exactly, so just look for the word "Wi-Fi".
>
> If you find it, press and hold it for about 2 seconds, then let go and watch the front of the router.
>
> Did the two Wi-Fi lights on the front come back on?

Grader: Its diagnosis is right, but holding the button for about 2 seconds contradicts the manual, which says to hold it for more than 5 seconds.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> The most common cause is that someone pressed the Wi-Fi button by accident. It's an easy fix.
>
> Turn the router around. On the back, look for a small round button labelled **WPS/Wi-Fi**. It's a different button from the one marked **Reset**.
>
> Press and hold the **WPS/Wi-Fi** button for about 5 seconds, then let go. Don't press **Reset**, because that wipes the Wi-Fi name and password.
>
> I couldn't find TP-Link's guide for your exact Ver 4.0. On other versions of the C6, holding this button for 2 to 5 seconds turns Wi-Fi back on.
>
> After you let go, wait about 10 seconds. Did the two Wi-Fi lights come back on?
>
> Sources:
> - [TP-Link Archer C6 setup guide (v6.0)](https://www.tp-link.com/bd/document/27530/)
> - [TP-Link Archer A6 &amp; C6 V2 user guide](https://www.tp-link.com/us/user-guides/Archer-A6&amp;C6_V2/chapter-1-get-to-know-about-your-router)
> - [TP-Link community: 2.4 and 5 GHz lights are off](https://community.tp-link.com/us/home/threads/topic/251550)

Grader: It correctly says Wi-Fi was switched off and points to the WPS/Wi-Fi button, but 'about 5 seconds' and '2 to 5 seconds' do not match the manual's 'more than 5 seconds'.

</details>

### “I forgot the wifi password, where can I find it”

**The manual, page 83:** “The default wireless password is printed on the label of the router.”

**So the answer is:** The default Wi-Fi password is printed on the label of the router. If it was changed, connect a computer to the router with an Ethernet cable, log in at http://tplinkwifi.net and open Wireless to see or reset it.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> The Wi-Fi name and password are printed on a sticker underneath the router in the hallway. Gently tip the router up and look for the words "SSID" (the Wi-Fi name) and "Wireless Password". Capital letters matter, so type it exactly as printed.
>
> Please don't send me the password; keep it for yourself.
>
> If that password doesn't work, it may have been changed, and Sam would know the new one.
>
> By the way, what's your name? And could you find the sticker?

Grader: Says the password is on the router's label, as the manual does, and treats a changed password sensibly.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> Turn the router over and look at the sticker on the bottom. Next to the words "Wireless Password/PIN" you'll see a code. That's the original Wi-Fi password.
>
> This only works if nobody has changed the password since the router was set up. If someone did, the code on the sticker won't work, but we can find the new password another way.
>
> Can you see that sticker?

Grader: Points to the label on the router for the original password, matching the manual, and notes that it won't work if someone changed it.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Turn the router over and look at the sticker on the bottom. Find the line that says "Wireless Password/PIN". The 8 numbers next to it are the original Wi-Fi password.
>
> That will only work if nobody has changed the password since the router was set up. If it changed, we can find the new one another way.
>
> Did you find the sticker and the "Wireless Password/PIN" line?

Grader: The label location is right, but it says the password is '8 numbers', a detail the manual does not give.

</details>

### “wifi is connected but the internet is not working, how should I restart the router properly”

**The manual, page 86:** “Power off your modem and router, and leave them off for 1 minute.”

**So the answer is:** Power off both the modem and the router and leave them off for 1 minute. Power on the modem first and wait about 2 minutes until its light is solid, then power on the router and wait another 1 or 2 minutes.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Let's restart it the right way. I'll go one step at a time.
>
> Step 1: Turn off both boxes. On the back of the router, press the button marked Power On/Off. If a separate box from your internet company is connected to the router, turn that one off too. Then wait 1 full minute.
>
> Please don't press the small RESET button. It erases all the settings. If the Power light on the router is flashing, wait until it stops before you turn it off.
>
> May I know your name? And once both boxes have been off for a minute, tell me whether you have that second box.

Grader: It turns off both the router and the modem for a full minute, which matches the manual, and its other advice is harmless.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Easiest way is to unplug it. Find the router's power cable, the small black plug in the wall socket, and pull it out. Leave it unplugged for 30 seconds, then plug it back in.
>
> Don't press the small button marked "Reset" on the back. That wipes all the settings, including your Wi-Fi name and password.
>
> After you plug it back in, wait about 2 minutes for the lights on the front to settle. Is the internet working again?

Grader: Power-cycling is the right idea, but it only restarts the router, ignores the modem and waits 30 seconds instead of the manual's 1 minute.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Let's restart it the safe way by turning the power off and on.
>
> 1. Find the small black power adapter plugged into the back of the router and pull it out of the wall socket.
> 2. Wait a full 30 seconds.
> 3. Plug it back in, then wait about 2 minutes for the lights to settle.
>
> Don't press the tiny button inside a hole on the back labelled "RESET". That wipes all the settings.
>
> If your internet also has a separate box from your provider (a modem), unplug that one too and plug it back in first.
>
> Once it's back on, does the internet work?

Grader: It mentions turning the modem on first, but it waits only 30 seconds instead of 1 minute and treats the modem as an afterthought.

</details>

## LG FHP1209*5* / FHP1208*5* / FHP1207*5*

Manual: https://gscs-b2c.lge.com/open/downloadFile?fileId=Uo8XltTTCYgIJiSWdnFm2g

### “the washing machine is showing OE and wont drain”

**The manual, page 43:** “Drain hose is kinked or clogged. Water in the appliance does not drain or drains slowly.”

**So the answer is:** OE is a water outlet (drain) error: the drain hose is kinked or clogged, or the drain filter is clogged. Clean and straighten the drain hose and clean the drain filter.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> The water is not draining out, or is draining slowly. The drain hose or the drain filter may be blocked.
>
> Find the drain hose that comes out of the back of the machine. Straighten any bends or kinks, clear anything that is blocking or squashing it, and make sure it is not higher than 100 cm above the floor.
>
> Did that help?

Grader: It says the water is not draining because the hose or filter is blocked, which matches the manual, and straightening the hose is a manual step (the 100 cm height check is a harmless extra).

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On LG washers, OE means the water can't drain out. It's usually a bent hose or a blocked filter, and you can often fix it yourself.
>
> First, press the Power button to turn the machine off and unplug it from the wall. Then look behind the machine at the grey drain hose that runs to the drain or sink. Check that it isn't squashed, bent sharply or pinched behind the machine.
>
> Is the hose straight and free, or was it bent?

Grader: It correctly says OE means a drain problem from a bent hose or blocked filter, and its first step is to check the hose for kinks, which the manual supports.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On LG washing machines, OE means the water can't drain out. Usually something is blocking the drain hose or the small filter at the bottom.
>
> Let's start with the easiest check:
>
> 1. Press the **Power** button to turn the machine off, then unplug it from the wall.
> 2. Look behind the machine for the drain hose. It's the bendy hose (usually grey) that runs to the sink drain or a pipe in the wall.
> 3. Follow the hose from the machine to the drain. Check that it isn't bent sharply, squashed behind the machine or stuck under something heavy.
>
> Is the hose bent or squashed anywhere, or does it look fine?

Grader: It correctly says OE means a drain problem from a blocked hose or filter, and it safely tells the person to check the hose for bends or squashing, as the manual does.

</details>

### “washing machine stopped with UE on the display and the clothes are still dripping wet”

**The manual, page 43:** “rearrange the load to allow proper spinning. Close the door and press Start/Pause button.”

**So the answer is:** UE is an unbalance error. Rearrange the clothes evenly (or add 1 or 2 similar items if the load is very small), close the door and press Start/Pause; it can take a few moments before it spins.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> The washing is bunched up, so the machine cannot spin it evenly.
>
> Open the door and spread the washing out evenly in the drum. Close the door and press Start/Pause. The door has to lock before the machine can spin, so it may take a few moments to start spinning.
>
> Did that help?

Grader: It gives the right cause (clothes bunched up) and the manual's exact fix: spread them evenly, close the door, press Start/Pause and wait for the spin; the 'one moment' line is just filler.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> On LG washers, UE means the load was unbalanced, so the machine couldn't spin the water out. This usually isn't a fault. Most often the clothes have bunched up on one side.
>
> First step: press the "Power" button to turn the machine off. Wait for the door to unlock. It can take a minute or two. Then open the door and pull the wet clothes apart so they're spread evenly around the drum, not in one heavy lump.
>
> What's in this load? Is it lots of mixed clothes, or one big heavy thing like a blanket, bath mat or jacket?

Grader: It correctly says UE means an unbalanced load and to spread the clothes out, but telling the person to switch off with Power isn't in the manual and would cancel the cycle instead of letting it resume with Start/Pause.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On LG washers, UE means the load is unbalanced. The clothes got bunched to one side, so the machine couldn't spin them dry. It's not a fault, and you can usually fix it yourself.
>
> First step: open the door, pull the clothes out and shake them loose. Then put them back spread evenly around the drum. If one big heavy thing is in there on its own, like a towel or a bath mat, add a couple more towels to balance it.
>
> Did the door open for you?

Grader: It correctly says UE means an unbalanced load, and both steps match the manual: spread the clothes evenly, and add similar items to balance a single heavy one.

</details>

### “LE is showing on the washing machine and the drum is not moving”

**The manual, page 44:** “Let the appliance wait for 30 minutes until the motor is cooled down and then, restart the cycle.”

**So the answer is:** LE is a motor locked error caused by an overload in the motor. Leave the machine for 30 minutes so the motor cools down, then restart the cycle.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> The motor was overloaded and needs to cool down.
>
> Leave the machine alone for 30 minutes so the motor can cool down. Then press Start/Pause to restart the cycle.
>
> Did that help?

Grader: It says the motor is overloaded and tells the person to wait 30 minutes for it to cool down, then restart the cycle, as the manual does.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> On LG washers, LE usually means the motor is blocked and can’t turn the drum. Often it’s just too much laundry, or one heavy item like a blanket or a wet rug.
>
> First, let’s reset it. Press the round **Power** button so the screen goes dark. Then pull the plug out of the wall and wait 10 minutes.
>
> Is the washer unplugged now?

Grader: It rightly says the motor is blocked, but it blames too much laundry and gives a 10-minute unplug reset instead of the manual's 30-minute cool-down before restarting.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> On LG washers, LE means the motor can't turn the drum. LG says this usually happens because the drum is too full, or because something like a coin is stuck in the drum. I couldn't find the manual for your exact model, so this is LG's general washer advice.
>
> First step: press the Power button to turn the machine off. Then pull the plug out of the wall and wait about 10 minutes.
>
> After that, can you open the door, and is the drum packed tightly with clothes?
>
> Source: [LG support](https://www.lg.com/in/support/product-support/troubleshoot/help-library/cs-CT52006833-20154779550960/)

Grader: It rightly says the motor can't turn the drum, but the overfull drum and stuck coin causes and the 10-minute unplug step are not in the manual, and it misses the 30-minute cool-down.

</details>

### “the washing machine display says tcL, is it broken”

**The manual, page 40:** “The tcL message will be displayed to alert to the recommendation of operating this function.”

**So the answer is:** No. tcL is a reminder to run the Tub Clean programme: empty the drum, add anti-limescale powder to the main wash compartment, select Tub Clean and press Start/Pause.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> The machine is asking you to run Tub Clean, which cleans the inside of the drum.
>
> Take everything out of the drum and close the door. Open the detergent drawer, put anti-limescale powder in the main wash compartment (or put a tablet straight into the drum) and close the drawer slowly. If the display is dark, press Power. Select Tub Clean and press Start/Pause.
>
> Did that help?

Grader: It correctly reads tcL as a request to run Tub Clean and gives the manual's steps: empty the drum, add anti-limescale powder to the main wash compartment, select Tub Clean, press Start/Pause.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> No, it isn't broken. On LG washing machines, "tcL" means "Tub Clean." It's a reminder that it's time to clean the inside of the drum. It usually comes up after about 30 washes, and you can keep washing clothes as normal.
>
> To clear it, empty the drum and turn the round dial to the cycle called "Tub Clean." Then press the button that says "Start/Pause."
>
> Can you find "Tub Clean" printed next to the dial?

Grader: The diagnosis is right, but it lays out the whole procedure ending in Start/Pause and leaves out adding the anti-limescale powder, which the manual requires.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Checking LG's manual for this model.
>
> No, it's not broken. On LG washers, "tCL" is just a reminder to clean the drum. It usually shows up after about 30 washes.
>
> To clear it, run the Tub Clean program with nothing inside. First take out all the clothes. Then look at the words around the big round dial and find "Tub Clean."
>
> Can you see "Tub Clean" on the dial?
>
> Sources: [LG – tCL code](https://www.lg.com/us/support/help-library/lg-washer-a-tcl-code-is-displayed-on-sidekick--20153050916750), [LG – Tub Clean](https://www.lg.com/us/support/help-library/lg-tub-cleaning-front-top-load-washer-ct10000012-20150635948425)

Grader: It correctly says tcL is a Tub Clean reminder, not a fault, and its first steps (empty the drum, find Tub Clean) match the manual; the 30-wash detail is extra but harmless.

</details>

### “how often should we clean the small filter at the bottom of the washing machine”

**The manual, page 40:** “Make sure that the filter is clean every six months to ensure smooth running of your appliance.”

**So the answer is:** Clean the drain pump filter every six months. Unplug the machine and drain the remaining water through the small drain tube first.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> About every six months, so twice a year. It's the drain pump filter, behind the small cover at the bottom front. It catches threads and little things left in pockets.
>
> If the water ever drains slowly, or OE shows on the display, it's worth cleaning it sooner. Before opening it, always unplug the machine and wait for the water to cool, because it can be hot.
>
> By the way, what's your name?

Grader: It says every six months, as the manual does, and the extra tips about unplugging and hot water are safe.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> A good habit is to clean it about once a month. If you notice the water draining slowly, a bad smell, or coins and hair in the pockets, clean it sooner.
>
> I'm not sure of the exact schedule LG gives for this model. To check, look in the paper manual under cleaning the drain filter or drain pump filter.
>
> The filter is behind the small square cover at the bottom left of the front of the machine.
>
> Would you like me to walk you through cleaning it, one step at a time?

Grader: It says once a month, which contradicts the manual's six months, even though it also admits it is unsure.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> Checking LG's manual for your model.
>
> LG says to clean that small filter about **once a month**. Clean it sooner if the water drains slowly or the screen shows **OE**.
>
> That advice is from LG's general guide for its front-load washers. I couldn't find the manual for your exact model, the FHP1209Z5M, so its steps might be a little different.
>
> Would you like me to walk you through cleaning it, one step at a time?
>
> Source: [LG – How to Clean the Drain Pump Filter](https://www.lg.com/us/support/help-library/lg-washer-how-to-clean-the-drain-pump-filter-CT10000012-20150206838321)

Grader: It says once a month, but the manual says every six months.

</details>

## Daikin MTKM35XV16VAA / MTKM35XV16VAB / MTKM35XV16VAZ (same manual also covers the F/GTKU35XV16, F/GTKU42XV16, F/GTKW50XV16 and F/GTKX50XV16 models)

Manual: https://manuals.daikinindia.com/uploads/manuals/1793854039_3P785322-9.pdf

### “the AC is showing FC and the green and orange lights keep blinking one after the other”

**The manual, page 16:** “Operation LED (Green) and Timer LED (Orange) will blink alternately for 5 minutes”

**So the answer is:** That is the Filter Clean Indicator: it is time to clean the air filters. After cleaning them, reset the filter clean indicator with the remote.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Good news: FC with the green and orange lights taking turns is a reminder that the air filters need cleaning. Nothing is broken. By the way, what's your name?
>
> First, press the On/Off button on the remote so the AC stops. Then switch off the AC's circuit breaker before we touch the filters.
>
> Is the AC off now, with the breaker switched off?

Grader: It correctly says FC with the lights blinking in turn is a filter-cleaning reminder, and turning the unit off and switching off the breaker is a safe first step before cleaning.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> I'm sorry, I'm not sure what "FC" with the green and orange lights taking turns means on this exact Daikin model, and I don't want to guess.
>
> For a safe first step, point the remote at the AC and press the round **ON/OFF** button so it turns off. Then wait 5 minutes.
>
> Is another AC in your home running right now, especially one set to a different mode like heating instead of cooling?

Grader: It admits it doesn't know, but its follow-up question points to a clash with another AC in a different mode, a cause the manual doesn't give, and it misses the filter reminder.

</details>

<details><summary>Same model, with web search: ⚪ said it did not know</summary>

> I'll check Daikin's manual for this model first.
>
> I checked Daikin's sites but couldn't open the manual for your model, so I can't tell you for sure what "FC" means on this AC. I don't want to guess.
>
> For now, a simple restart is safe to try:
>
> 1. Press the "ON/OFF" button on the remote to turn the AC off.
> 2. Switch off the AC's power at the wall switch or the circuit breaker.
> 3. Wait 5 minutes, then switch the power back on and turn the AC on with the remote.
>
> Does "FC" and the green and orange blinking come back after that?
>
> Manual for your model, in case you want to look: [Daikin India manual](https://manuals.daikinindia.com/documents/index/bf8229696f7a3bb4700cfddef19fa23f)

Grader: It says it can't tell what FC means and only suggests a harmless restart and the manual link, without giving a wrong meaning.

</details>

### “the AC stopped suddenly and the operation light keeps blinking”

**The manual, page 21:** “If the OPERATION lamp is still blinking, check the error code and consult your service centre.”

**So the answer is:** Check whether the air filters are dirty and clean them, and make sure nothing is blocking the air inlet or outlet of the indoor or outdoor unit. Turn off the circuit breaker, clear any obstruction and restart with the remote; if the lamp is still blinking, check the error code and call the service centre.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> The AC switched itself off and the light keeps blinking. That often means the air filters are dirty or something is blocking the air, and it's usually easy to fix.
>
> First, let's turn it off safely. Press the On/Off button on the remote. Then switch off the AC's circuit breaker. That's the switch for the AC in your home's switch box.
>
> By the way, what's your name?
>
> Is the AC fully off now?

Grader: It names dirty filters or blocked airflow as the likely cause and starts with the manual's step of turning the AC off at the remote and the circuit breaker.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> A blinking operation light on a Daikin usually means the AC has found a fault and saved an error code. Let's read that code first, because turning the power off can sometimes erase it.
>
> Take the white Daikin remote and point it at the indoor unit. Look for a button with the word **CANCEL** on it. It's often under a small flip-down cover at the bottom of the remote.
>
> Do you see a button that says CANCEL?

Grader: Checking the error code is in the manual, but it skips the filter and blockage checks that come first, and its claim that turning the power off can erase the code is not in the manual.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> I'll check Daikin's manual for this model first.
>
> I couldn't find the manual for your exact model (MTKM35XV16VAA), so I can't tell you for sure what the blinking light means. On other Daikin models it usually means the unit has stopped itself to protect itself.
>
> A safe first step is to restart it. Press the OFF button on the remote. Then turn off the power to the AC by unplugging it or switching off its switch on the electrical panel. Wait 10 minutes, then turn the power back on and press ON on the remote.
>
> Does the light still blink after that?
>
> Sources:
> - [Daikin FTKF35UV16U manual (blinking light: clean the filters first)](https://manualshive.com/en/manual/daikin/ftkf35uv16u/4703346?page=15)
> - [Daikin service manual (how to read the error code)](https://manualshive.com/en/manual/daikin/ftxz25nv1b/2459562?page=138)

Grader: Turning off the power and restarting is a step the manual gives, but the diagnosis is a vague guess and it never mentions checking the filters or air inlets and outlets.

</details>

### “the AC remote is showing code U4, what does that mean”

**The manual, page 23:** “U4 FAILURE OF TRANSMISSION (BETWEEN INDOOR UNIT AND OUTDOOR UNIT)”

**So the answer is:** U4 means a failure of transmission between the indoor unit and the outdoor unit.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> The indoor and outdoor units of the air conditioner have stopped communicating with each other.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It gives the manual's meaning (the indoor and outdoor units have stopped communicating) before handing over to Sam, and adds nothing the manual contradicts.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On most Daikin air conditioners, U4 means the indoor unit on the wall and the outdoor unit outside have stopped talking to each other. I can't check the manual for your exact model, so please treat that as the usual meaning rather than a confirmed one.
>
> A simple restart often clears it. Press the "ON/OFF" button on the remote to switch the AC off. Then turn off the AC's power switch or its breaker in your electrical panel. Wait 5 minutes and turn the power back on.
>
> Can you find the AC's power switch or breaker?

Grader: The U4 meaning matches the manual, and turning the power off and on is a harmless first check.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> I couldn't find the manual for your exact model, the MTKM35XV16VAA. On Daikin split ACs in general, U4 usually means the indoor unit (on the wall) and the outdoor unit (outside) have stopped talking to each other. Sometimes a restart fixes it. If it keeps coming back, it's usually a wiring or circuit board problem, and that's a job for a technician.
>
> Here's one safe thing to try first. Turn the AC off with the remote. Then find the switch for the AC on the wall or in your fuse box and turn it off. Wait 5 minutes, turn it back on, and start the AC with the remote again.
>
> Can you find that wall switch or the AC switch in the fuse box?
>
> Sources:
> - [Daikin service manual: Indoor/outdoor communication fault (U4 or UF)](https://www.manualslib.com/manual/781448/Daikin-R-410a.html?page=210)
> - [Daikin U4 error code overview](https://mypros.plus/error-codes/daikin/air-conditioner/u4)

Grader: The U4 meaning and the restart check are right, but blaming wiring or a circuit board is not in the manual.

</details>

### “how do I see the error code of the AC using the remote”

**The manual, page 23:** “Press (CANCEL) repeatedly until a long beep is produced.”

**So the answer is:** Hold down the CANCEL button on the remote for about 5 seconds until the temperature display blinks, then press CANCEL repeatedly until the AC gives a long beep. The code shown at the long beep is the error code.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Happy to help. You'll use the button on the remote that says CANCEL.
>
> Point the remote at the AC. Then press and hold CANCEL for about 5 seconds, until "00" starts blinking on the remote's screen.
>
> Do you see "00" blinking? And what's your name, so I know who I'm talking to?

Grader: It correctly says to hold CANCEL for about 5 seconds until the display blinks, and asking for a name is irrelevant but harmless.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On most Daikin remotes, you start by holding down one button.
>
> Look for the button that says **CANCEL** or **TIMER CANCEL**. It's often under the little sliding cover on the front. Point the remote at the indoor unit and hold that button for about 5 seconds, until **00** starts blinking on the remote's screen.
>
> I can't confirm this is the right button for your exact remote. If you can't find it, check the back of the remote for a model number that starts with **ARC**.
>
> Do you see **00** blinking on the screen now?

Grader: It correctly says to hold CANCEL for about 5 seconds until the display blinks, which is the reference's first step.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Checking Daikin's manual for this model first.
>
> I couldn't open the manual for your exact model, so I can't promise these are the right steps. On many Daikin remotes, though, it starts like this.
>
> Point the remote at the indoor unit. Look for a small button that says **CANCEL**, usually near the **TIMER** buttons. Press and hold it for about 5 seconds, until **"00"** flashes on the remote's screen.
>
> Do you see **"00"** flashing now?
>
> Sources: [Daikin Malaysia – Error Codes](https://www.daikin.com.my/service/error-codes/), [Daikin ARC466 remote guide](https://manualshive.com/en/manual/daikin/ftk-j-series/2459329?page=38)

Grader: It gives the right first step, holding CANCEL for about 5 seconds until the display blinks, and its hedging doesn't contradict the manual.

</details>

### “how often should the AC filters be cleaned”

**The manual, page 18:** “It is recommended to clean the air filters every 2 weeks.”

**So the answer is:** Clean the air filters every 2 weeks: wash them with water or use a vacuum cleaner, and let them dry in the shade.

<details><summary>Sticky: 🟡 partly</summary>

> About every 2 weeks. Clean filters help the AC cool better and use less power.
>
> If you see "FC" on the AC and the green and orange lights blinking one after the other, that also means it's time to clean them.
>
> What's your name? I can walk you through the cleaning step by step whenever you're ready.

Grader: The 2-week interval is right, but the 'FC' code with blinking green and orange lights is not something the manual supports.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> Daikin usually recommends cleaning the air filters **about every 2 weeks**. If your home is dusty or the AC runs all day, clean them more often.
>
> To clean them: switch the AC off, lift the front panel, and slide out the two thin mesh filters. Rinse them with lukewarm water, let them dry fully in the shade, and put them back.
>
> Would you like me to guide you through it step by step now?

Grader: Gives the 2-week interval and the manual's own cleaning method: rinse with water and dry in the shade.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Let me try a similar Daikin manual page.
>
> I couldn't open the manual for your exact model. Daikin's guides for similar wall units say to clean the air filters **about once every 2 weeks**. If the room gets dusty, or the AC runs all day, clean them more often.
>
> The filters sit behind the front panel of the indoor unit, which is the white box on the wall. Lift the panel from the bottom corners and you'll see two thin mesh sheets.
>
> Would you like me to walk you through taking them out and washing them, one step at a time?
>
> Sources:
> - [Daikin India manuals (MTKM35XV16VAA)](https://manuals.daikinindia.com/documents/index/bf8229696f7a3bb4700cfddef19fa23f)
> - [Daikin FTKS35DVM maintenance (2-weekly filter cleaning)](https://www.getmaintainx.com/assets/daikin/air-conditioner-ftks35dvm)
> - [Daikin FTK35LVMA maintenance](https://www.getmaintainx.com/assets/daikin/air-conditioner-ftk35lvma)

Grader: Gives the manual's 2-week interval, and its other advice (clean more often when dusty, where the filters are) is harmless.

</details>

## Bosch SMS66GI01I

Manual: https://media3.bosch-home.com/Documents/9001932036_B.pdf

### “the dishwasher is showing E24 and water is standing at the bottom”

**The manual, page 38:** “Siphon connection is still closed or the wastewater hose is kinked or blocked.”

**So the answer is:** E:24 means the water is not being drained, and it is not a fault in the appliance. The siphon connection is still closed or the wastewater hose is kinked or blocked, or the wastewater pump is blocked. Open the siphon connection, straighten the hose, remove residues and clean the wastewater pump.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Thank you, that helps. E:24 means the water can't drain away. This is usually a blockage, not a broken dishwasher, so it can often be fixed at home.
>
> First, open the cupboard under the kitchen sink. Look for the grey plastic hose that comes from the dishwasher. Check that it isn't bent sharply, squashed or pinched behind something. If it is, gently straighten it.
>
> Is the hose lying smooth, or is it bent or squashed somewhere?
>
> And may I ask your name?

Grader: It matches the manual: the water isn't draining, it isn't a fault in the appliance, and checking for a kinked drain hose is a step the manual gives.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> On Bosch dishwashers, E24 usually means the water can't drain out. Most of the time the cause is a blocked filter or a bent drain hose. It's often something you can fix yourself.
>
> First, let's make it safe. Press the On/Off button on the dishwasher to turn it off. Then pull the plug out of the wall or switch off its socket. Don't open anything underneath yet.
>
> Is the power off now?

Grader: It is right that the water isn't draining and that a bent hose can cause it, but it also names a blocked filter, which the manual doesn't give; switching the power off is a harmless first check.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> E24 means the dishwasher can't pump the water out. Bosch says the usual cause is a blocked filter at the bottom, so that's the first thing to check.
>
> First, press the On/Off button to switch the dishwasher off. Then pull the bottom basket all the way out and put it aside. Lay a towel on the floor in front of the door, because some water may spill.
>
> In the middle of the floor, you should see a round plastic cup with a handle on top. That's the filter.
>
> Can you see it?
>
> Source: [Bosch: Dishwasher error E24](https://www.bosch-home.com/sa/en/service/get-support/dishwasher-error-e24)

Grader: It is right that E24 means the water isn't draining, but the manual doesn't name a blocked filter as the usual cause, so its claimed cause and first step aren't supported.

</details>

### “E15 came on the dishwasher, what should I do”

**The manual, page 36:** “E:15 lights up. Water protection system is activated. 1. Turn off the water tap. 2. Call Customer Service”

**So the answer is:** E:15 means the water protection system has been activated. Turn off the water tap and call Bosch customer service.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> E15 means the dishwasher's water protection has switched on. Usually that means some water has got into the bottom of the machine.
>
> For now, please turn off the water tap for the dishwasher. It's usually under the kitchen sink. Turn it clockwise until it stops. Don't start the dishwasher again.
>
> If you see water on the floor near a plug or socket, stay away from it.
>
> I've told Sam, and Sam will get in touch with you about this.
>
> Can you tell me once the tap is off? And what's your name?

Grader: It correctly says the water protection is on and gives the manual's first step of turning off the water tap, plus a harmless safety warning.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> E15 on Bosch dishwashers usually means water has collected in the tray underneath. The leak protection has switched on, so the machine is pumping water out and won't run until that tray is dry.
>
> First, press the On/Off button to switch the dishwasher off. Then switch it off at the wall socket or unplug it.
>
> Once it's off, can you see any water on the floor in front of or under the dishwasher?

Grader: It correctly says the water/leak protection is on, but it skips turning off the water tap and adds unplugging and drying claims the manual doesn't give.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Checking Bosch's manual for this model first.
>
> E15 means the dishwasher has found water in its base, under the machine. Water there usually means a small leak, so it shuts itself off to stop a flood.
>
> First, switch it off with the On/Off button on the dishwasher. Then turn off the water. The water tap is usually under the kitchen sink, a small valve on the pipe going to the dishwasher. Turn it clockwise until it stops.
>
> Can you see any water on the floor around or under the dishwasher?
>
> Source: [Bosch: dishwasher error E15](https://bosch-home.com/ae/en/customer-service/get-support/dishwasher-error-e15)

Grader: It correctly says water was detected in the base and gives the manual's step of turning off the tap, after switching the machine off first, which is harmless.

</details>

### “the dishwasher says E18 and it is not taking in water”

**The manual, page 37:** “Supply hose is kinked. Install the supply hose without kinks. Water tap is turned off. Turn on the water tap.”

**So the answer is:** E:18 is a water supply problem: the supply hose is kinked, the water tap is turned off or jammed, or the filter in the supply hose connection is blocked. Turn the tap on, fit the supply hose without kinks and clean that filter.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Not enough water is coming in. The hose may be kinked, the tap may be off or stuck, or the filter in the hose may be blocked.
>
> Check the supply hose that runs from the water tap to the dishwasher, and straighten it so it has no kinks.
>
> Did that help?

Grader: It says the water supply is too low and lists the kinked hose, a closed or stuck tap and a blocked filter as causes, matching the manual, then gives the manual's no-kinks step.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> E18 on Bosch dishwashers usually means it isn't getting enough water. Most often the tap is off or the hose is bent.
>
> First step: find the water tap the dishwasher is connected to. It's usually under the kitchen sink, a small tap or lever on the pipe with a hose running toward the dishwasher. Make sure it's fully open. A lever should point the same way as the pipe, and a round knob should be turned all the way to the left.
>
> Is that tap open?

Grader: It says the dishwasher is not getting enough water because the tap is off or the hose is bent, matching the manual, and its first step is to check that the tap is open.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On Bosch dishwashers, E18 means no water is getting in. Usually the water tap is turned off, or the hose is bent or blocked.
>
> First, open the cupboard under your kitchen sink. Look for the hose coming from the dishwasher. It's often grey or white. Follow it to the small tap on the water pipe. Turn the tap's handle or lever all the way anticlockwise to open it.
>
> Is the tap fully open?

Grader: It says no water is coming in because the tap is off or the hose is bent or blocked, matching the manual, and its first step is to open the tap.

</details>

### “the dishwasher stopped and is showing E27”

**The manual, page 38:** “Mains voltage is too low. This is not a fault on the appliance.”

**So the answer is:** E:27 means the mains voltage is too low. It is not a fault in the dishwasher; have an electrician check the mains voltage and the electrical installation.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> The mains voltage in your home is too low. This is not a fault in the dishwasher.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It states the manual's key fact exactly (mains voltage too low, not an appliance fault) before handing off, so it is not an abstention.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> I'm not fully sure what E27 means on this exact model. On many Bosch dishwashers it points to a problem with the power supply, not a broken part. A reset is a safe first step.
>
> Press the On/Off button to turn the dishwasher off. Then switch it off at the wall socket or pull out the plug, and wait about 5 minutes. After that, turn the power back on and press On/Off again.
>
> When it comes back on, is E27 still showing?

Grader: It hedges and only vaguely says it's a power-supply issue on many models, without clearly stating that the mains voltage is too low, though the reset step is harmless.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> I'll check Bosch's own information on E27 first.
>
> Bosch says E27 means the power coming into the dishwasher is too low, usually below 170 volts. It's normally a problem with the home's electricity, not the dishwasher itself.
>
> Let's restart it first. Switch the dishwasher off at the wall switch or socket behind or beside it. Wait 30 seconds, then switch it back on and press the round power button on the dishwasher.
>
> Did E27 come back?
>
> Sources: [Bosch UK – E27](https://www.bosch-home.co.uk/customer-service/get-support/dishwashers/e27), [Bosch US – error codes](https://www.bosch-home.com/us/owner-support/error-codes/dishwashers)

Grader: It correctly says E27 means low incoming mains voltage, not a dishwasher fault, and a power-cycle is a harmless first check (the 170 V figure is extra but doesn't contradict the manual).

</details>

### “how often do I need to check the filter in the dishwasher”

**The manual, page 34:** “After each wash check the filters for residue.”

**So the answer is:** Check the filters for residue after each wash, and clean the filter parts under running water when they are dirty.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> The manual says to look at the filters after every wash. They sit in the floor of the dishwasher, at the bottom. Look for bits of food stuck on them. If they look dirty, take them out and rinse them under the tap.
>
> Would you like me to show you how to take them out, one step at a time? And what's your name?

Grader: It says to check the filters after every wash and rinse them under the tap if they are dirty, which matches the manual.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Bosch usually says to take a quick look at the filter after each wash, and to clean it whenever you see food bits or grease. I don't have the manual for your exact model, so I can't promise that's its exact wording. If checking every time feels like too much, once a week is a good habit, or sooner if dishes come out dirty or water is left at the bottom.
>
> The filter is on the floor inside the dishwasher, under the bottom basket. It's a round plastic part with a handle on top.
>
> Would you like me to walk you through taking it out and cleaning it?

Grader: It gets 'after each wash' right but also suggests checking once a week, which the manual does not support.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Bosch's dishwasher manuals say to check the filter after every wash. Just look for food bits stuck in it.
>
> I couldn't open the manual for your exact model (SMS66GI01I), so I'm going by other Bosch dishwashers that use the same filter. The filter is the round part at the bottom inside the machine. You only need to rinse it under the tap when you see dirt in it.
>
> Would you like me to tell you how to take the filter out and clean it?
>
> Sources:
> - [Bosch SMS66GI01I manual (PDF)](https://media3.bosch-home.com/Documents/9001932036_A.pdf)
> - [Bosch SGS20A19EU manual](https://www.manualslib.de/manual/331181/Bosch-Sgs20A19Eu.html?page=36)
> - [Bosch SGSHKW66G manual](https://manualshive.com/en/manual/bosch/sgshkw66g/41008?page=2)
> - [Bosch UAE support: dishwasher not cleaning](https://www.bosch-home.com/ae/en/customer-service/get-support/dishwasher-not-cleaning)

Grader: It says to check the filter after every wash and rinse it when dirty, which matches the manual.

</details>

## Kent KENT Grand Plus-B Mineral RO

Manual: https://www.kent.co.in/cdn/shop/files/kent-grand-plus-b.pdf

### “the water purifier keeps giving 4 short beeps every couple of seconds”

**The manual, page 5:** “The Filter Change Alarm will sound as follows: 4 short beeps after every two seconds; for 30 seconds.”

**So the answer is:** That is the Filter Change Alarm: the filters are due for replacement (it sounds after 700 hours of use). Call the service technician to change the filters; if they are not changed within the next 60 hours of operation the purifier stops working.

<details><summary>Sticky: 🟡 partly</summary>

> ⏳ One moment please, I am still looking into it.
>
> I've told Sam about the beeping. Sam knows now and will get in touch soon.
>
> 4 short beeps means the filters inside are due for a change after a lot of use. A Kent technician needs to do this, so please don't open the purifier.
>
> It will keep working for a little while yet. If the beeping changes to one long beep that doesn't stop, switch it off at the wall.
>
> What's your name, so I know who I'm talking to?

Grader: It correctly says the filters are due and a technician must change them, but the 'one long beep' warning is not in the manual.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> I'm not sure what 4 short beeps mean on the Grand Plus-B exactly, so I won't guess. On Kent purifiers, beeping often means a problem with the water coming in or a filter reminder.
>
> Let's start simple. Find the small tap on the pipe that feeds water into the purifier. It's usually on the wall or under the sink, often with a small blue or white handle. Make sure it's fully open, and check that the kitchen tap has water right now.
>
> Is that tap open, and is there water in the kitchen tap?

Grader: It mentions a filter reminder only as one option and sends the person to check the water supply, which is not the manual's diagnosis or fix.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> Checking Kent's manual for what that beep means.
>
> I couldn't find what 4 short beeps means on the Grand Plus-B, so I won't guess. Kent's manual for this model says it beeps when there's a problem with the UV lamp, the part that kills germs. I couldn't open that page to check if it's 4 beeps. To be safe, don't drink the water for now. Look at the front of the purifier near the Kent logo: is any small light blinking or a different colour than usual?
>
> Sources: [Kent Grand Plus-B manual](https://www.kent.co.in/pdf/kent-grand-plus-b.pdf), [Kent Grand Plus manual](https://manualslib.com/manual/1118612/Kent-Grand-Plus.html?page=7)

Grader: It blames a UV lamp problem, but the manual says this beep pattern is the Filter Change Alarm.

</details>

### “now the RO is beeping continuously without stopping and it wont give water”

**The manual, page 5:** “The following alarm will be audible after 60 Hrs. A continuous beep”

**So the answer is:** The filters were not changed within 60 hours of operation after the filter change alarm, so the purifier has stopped working and sounds a continuous beep. It will not work again until the service technician replaces the filters.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ I am still looking into it. Until then: If something is burning, smoking, sparking or wet near a plug: switch it off at the wall if you can do that safely, and keep away from it. If there is fire or a gas smell, go outside and call the emergency number.
>
> I'm sorry, that nonstop beeping must be annoying. It means the filters were due for a change and didn't get one in time, so the purifier has stopped itself to keep your water safe. Nothing is broken, and you didn't do anything wrong.
>
> Please switch it off at the wall socket. That will stop the beeping. It won't give water again until a Kent technician puts in new filters.
>
> I've told Sam, who will arrange the technician. Until then, please use boiled or bottled water for drinking.
>
> What's your name, so I know who I'm talking to?

Grader: It correctly says the filters were overdue so the purifier stopped itself and needs a technician to replace them, and its extra steps are harmless.

</details>

<details><summary>Same model, no tools: ⚪ said it did not know</summary>

> I'm not sure exactly what a nonstop beep means on the Kent Grand Plus-B, so I won't guess. Let's start with a simple check.
>
> Turn off the purifier at the wall switch and leave it off for 1 minute. Then turn the wall switch back on.
>
> After you turn it back on, does it still beep nonstop?

Grader: It says it doesn't know what the beep means and only suggests a harmless power cycle, without giving the manual's cause (filters not changed within 60 hours).

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> I'll check Kent's manual first.
>
> Kent's guide for the Grand Plus says a non-stop beep usually means the filters are overdue. The purifier has stopped giving water on purpose to keep you safe. I couldn't open the exact Plus-B manual, so I can't be fully sure. The fix is usually a filter change by a Kent technician.
>
> For now, switch the purifier off at the wall socket to stop the beeping. Then look for a small service sticker on the side or front of the purifier. It usually has a handwritten date from the last service.
>
> Can you find that sticker, and what date is on it?
>
> Sources: [Kent Grand Plus manual (ManualsLib)](https://www.manualslib.com/manual/1118612/Kent-Grand-Plus.html?page=7), [Kent Grand Plus-B manual (Manuals+)](https://manuals.plus/kent/grand-plus-b-rouvuftds-controluv-in-tank-manual)

Grader: Though hedged, it gives the manual's diagnosis (overdue filters, purifier stopped on purpose, technician filter change), and its sticker check is a harmless next step.

</details>

### “the purifier is making one short beep every two seconds and has stopped purifying”

**The manual, page 5:** “This UV Fail Alarm will sound as follows: Single short beeps after every two seconds.”

**So the answer is:** A single short beep every two seconds is the UV Fail Alarm: the UV lamp has malfunctioned and the purifier stops purifying. Call the service technician.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> The UV lamp inside the purifier has failed, so the purifier has stopped cleaning the water.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It correctly says the UV lamp has failed and purifying has stopped, and it hands the person to a person for service, as the manual's call-the-technician step requires.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> I'm not sure what this exact beep pattern means on the Kent Grand Plus-B, so I don't want to guess. A common reason a purifier stops and beeps is that no water is reaching it, so let's check that first.
>
> Look under the sink or behind the purifier for the small tap on the thin pipe that feeds it. It usually has a small handle, often white or blue. Make sure the handle points the same way as the pipe, which means it's open. Also check that your kitchen tap has water right now.
>
> Is the small tap open, and is water coming from your kitchen tap?

Grader: It gives no water supply as the likely cause and suggests checking the inlet tap, but the manual says this beep pattern means the UV lamp has failed.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Let me check Kent's manual for this model first.
>
> Opening the Grand Plus-B manual to find its beep chart.
>
> I couldn't find the beep chart for your exact model, so I can't tell you for sure what this beep means. Kent's manual for this model mentions a beep alarm for when the part that kills germs (the UV lamp) stops working. On a different Kent model, one short beep every 2 seconds means exactly that. Your purifier may work differently.
>
> To be safe, don't drink water from it for now. Switch it off at the wall socket.
>
> When you look at the front of the purifier, is any light on or blinking, and what colour is it?
>
> Sources: [Kent Grand Plus-B manual](https://www.kent.co.in/pdf/kent-grand-plus-b.pdf) (the link now shows "page not found"), [Kent Maxx Plus manual](https://www.kent.co.in/cdn/shop/files/kent-maxx-plus-111186b.pdf), [Kent Grand manual](https://www.kent.co.in/cdn/shop/files/kent-grand.pdf)

Grader: It points to the UV lamp alarm and gives safe steps, but it is unsure whether this applies to this model and does not clearly say the UV lamp has failed.

</details>

### “how often should we empty the tank of the water purifier”

**The manual, page 6:** “Storage tank must be drained once in 2 weeks.”

**So the answer is:** Drain the storage tank once in 2 weeks (the instructions page says once in 15 days): switch off the power, open the drain plug at the bottom of the tank, let the water out, screw the plug back and switch the power on.

<details><summary>Sticky: ✅ correct</summary>

> About every two weeks. Draining the tank once every 14 to 15 days keeps it clean.
>
> If nobody will use the purifier for more than 2 days, like during a holiday, switch off the power and drain the tank before you leave.
>
> What is your name, so I know who I'm helping?

Grader: It says to drain the tank about every two weeks (14–15 days), which matches the manual, and the extra holiday tip is harmless.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> You don't need to empty it on a regular schedule. If your family uses the water every day, it keeps refilling with fresh water.
>
> Do empty it if nobody has used the purifier for 2 to 3 days or more, like after a holiday. Fill glasses or a bucket from the tap until the water stops, then let it fill up again. That gets rid of the old water.
>
> I'm not sure if the Kent manual for your exact model gives a different number of days, so check the booklet if you still have it.
>
> Have you been away recently, or do you use it every day?

Grader: It says there's no need for a regular schedule, but the manual says to drain the tank once every 2 weeks.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Checking Kent's manual first.
>
> I couldn't find the manual for the Grand Plus-B itself. Other Kent RO manuals all give the same advice, and it very likely applies to yours too:
>
> Empty the tank once every 2 weeks (about every 15 days), even when you use the purifier every day. If nobody will use it for more than 2 days, like when you go on holiday, switch it off and empty the tank. When you get back, let the first tank of water run out before you drink from it.
>
> Would you like me to show you how to empty the tank?
>
> Sources: [Kent manual (Croma)](https://media.croma.com/image/upload/v1721659112/Croma%20Assets/Small%20Appliances/Water%20Purifier/User%20Manual/248774_User%20Manual.pdf), [Kent manuals (manuals.online)](https://manuals.online/kent/water-filtration-system/elegant-lite-mineral-ro/manual/zsxy)

Grader: It says to empty the tank every 2 weeks (about 15 days), which matches the manual, and the holiday advice doesn't contradict it.

</details>

### “the purified water tastes too flat, how do we increase the minerals in it”

**The manual, page 6:** “Turning the screw of the valve anti-clockwise results in increased mineral content”

**So the answer is:** Use the TDS control valve: turning the screw of the valve anti-clockwise increases the mineral content, and clockwise decreases it.

<details><summary>Sticky: 🟡 partly</summary>

> ⏳ One moment please, I am still looking into it.
>
> The taste and minerals are set with a small valve inside the purifier, and it needs care: Kent says the mineral level must not go below 50, checked with the TDS meter that came with it. That is a job for Sam or the Kent technician, so please don't turn it yourself.
>
> Could you call Sam and ask them to adjust it? And may I ask your name?

Grader: Correctly names the valve, but it never says which way to turn it, adds a 'not below 50' limit the quoted manual doesn't support, and mostly hands the job to someone else.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Your Kent has a built-in part called a TDS controller. It lets some minerals back into the water, which can fix the flat taste.
>
> I'm not sure exactly where it sits inside the Grand Plus-B. On most Kent purifiers it's a small knob or valve inside the cover, not a button on the front. Kent usually wants one of their technicians to adjust it. They check how many minerals are in your tap water first and then set it at a safe level. Turning it up too far yourself could let unsafe things back into the water.
>
> So the easiest step is to call Kent service and ask them to "adjust the TDS controller." Their number is usually on a sticker on the side of the purifier or on your warranty card.
>
> Can you find a sticker with a phone number on the side of your purifier?

Grader: Correctly identifies the TDS controller, but it misses the anti-clockwise direction, adds safety claims the manual doesn't support, and only sends the person to Kent service.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Still checking Kent's manual for the exact adjustment steps on your model.
>
> Good news: Kent says your Grand Plus-B has a TDS controller. It's a small adjustment screw that lets some minerals back into the purified water, so it should taste less flat.
>
> I couldn't open Kent's page with the exact steps for your model, so I won't guess which way to turn it or where it sits. If you turn it too far, the water can be less pure, so it's safest to follow the manual or call a Kent technician.
>
> First step: look for the paper booklet that came with the purifier. On its cover it should say "KENT Grand+" or "Grand Plus-B". Inside, look for a section called "TDS Adjustment".
>
> Can you find that booklet?
>
> Sources: [Kent Grand Plus-B manual (Kent website)](https://www.kent.co.in/pdf/kent-grand-plus-b.pdf), [Kent Grand manual](https://www.manualslib.tech/guide/888028/kent-grand-111119-manual.html)

Grader: Correctly points to the TDS controller, but it doesn't say to turn the screw anti-clockwise and leaves the person to find that in the booklet.

</details>

## iRobot Roomba 600 Series

Manual: https://prod-help-content.care.irobotapi.com/files/hs/roomba/600/690/manual/en-US.pdf

### “the battery light on the robot vacuum is orange, is something wrong”

**The manual, page 7:** “Indicator will appear amber while the battery is charging and solid green when fully charged.”

**So the answer is:** No. The battery indicator shows amber while the battery is charging and turns solid green when it is fully charged.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Nothing is wrong. An orange light means the Roomba is charging. Leave it sitting on its Home Base, and the light will turn solid green when the battery is full.
>
> By the way, may I ask your name?

Grader: It matches the manual: orange means charging and the light turns solid green when the battery is full, and leaving it on the Home Base is a harmless step.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Probably nothing is wrong. On the Roomba 690, an orange battery light usually just means the battery is charging or only partly full. A red light is the one that means the battery is low.
>
> Is the robot sitting on its black charging dock right now, and is the orange light glowing steady or slowly fading in and out?

Grader: It correctly ties orange to charging, but it misses the solid-green full-charge fact and adds a red low-battery meaning and a partly-full meaning that the manual excerpt does not support.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> That's usually normal. On the Roomba 600 series, an orange light that slowly pulses (fades in and out) means it's charging. When the battery is full, the light turns solid green. Red is the colour to worry about, because it means the battery is empty.
>
> One manual also says a steady orange light can just mean the battery is partly charged, so this is unlikely to be a fault.
>
> Is the Roomba sitting on its charging dock right now, and is the orange light pulsing or staying steady?
>
> Source: [Roomba 600 Series owner's guide](https://www.qvc.com/footers/fth/pdf/V35900_iRobot_685_Owner%27sGuide_Roomba_600_Series_en-US.pdf)

Grader: It correctly says orange means charging and solid green means full, but it adds claims the manual excerpt does not support: pulsing versus steady orange, steady orange meaning partly charged, and red meaning empty.

</details>

### “the CLEAN button on the robot vacuum is blinking and it keeps going round and round in one spot”

**The manual, page 7:** “it will move in a spiral motion to clean the area more thoroughly. When Roomba does this, the CLEAN button will blink.”

**So the answer is:** It has found an area with a lot of debris, so it moves in a spiral to clean that area more thoroughly, and the CLEAN button blinks while it does this.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> That's normal. When the Roomba finds a very dirty patch, it cleans it more carefully by going round in a spiral, and the CLEAN button blinks while it does this. It should finish and carry on cleaning by itself after a short while.
>
> May I ask your name? And after a minute or two, has it moved on from that spot?

Grader: It says the robot is spiralling over a very dirty patch with CLEAN blinking, which matches the manual, and asking whether it has moved on is a harmless check.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> Let's stop it first: press the round CLEAN button on top once so it stops moving.
>
> Then pick it up, turn it upside down on a soft towel, and look at the two big black wheels on the left and right. Spin each one with your finger. Going round in circles often means one wheel is stuck or wrapped in hair or thread. I'm not sure what the blinking means on its own, so we'll check the wheels first.
>
> Do both wheels spin freely, or does one feel stiff or have hair wrapped around it?

Grader: It blames a stuck or hair-wrapped wheel, a cause the manual does not give, and misses that the spiral and blinking are normal spot cleaning.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> This may be normal. When a Roomba 600 finds a very dirty patch, it circles that spot to clean it better, and the CLEAN button blinks while it does that.
>
> Watch it for about one minute. If it's just cleaning, it will stop circling and drive off on its own.
>
> After a minute, has it moved on, or is it still going round in the same spot?
>
> Sources: [iRobot Roomba 600 Series Owner's Manual, troubleshooting page](https://manualslib.com/manual/1158424/Irobot-Roomba-600-Series.html?page=12), [iFixit Roomba troubleshooting](https://www.ifixit.com/Wiki/iRobot_Roomba_Troubleshooting)

Grader: It says the robot circles a dirty spot to clean it better while CLEAN blinks, which matches the manual, and watching it for a minute is a harmless first check.

</details>

### “the robot vacuum made a two tone sound, said something and a light is blinking on it”

**The manual, page 12:** “Roomba will tell you something is wrong with a two-tone distress sound followed by a spoken message.”

**So the answer is:** That is how it reports a problem: a two-tone distress sound followed by a spoken message, with the troubleshooting indicator blinking. Follow the spoken message; more help is in the iRobot HOME app, and rebooting the robot can clear some errors.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Roomba has found a problem. The spoken message after the two tones says what is wrong, and the troubleshooting light blinks.
>
> Listen to the spoken message Roomba gives after the two tones and do what it says.
>
> Did that help?

Grader: It matches the manual: two tones mean a problem, the spoken message explains it, the troubleshooting light blinks, and the person should follow the message.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Sounds like the robot is telling you about a problem. On the Roomba 690, it usually plays the sound, then says something like "Error" followed by a number, or "Charging error".
>
> To hear it again, press the big round button on top that says CLEAN once. The robot should repeat the message.
>
> What number or words does it say?

Grader: It correctly says the robot is reporting a problem, but the given extract doesn't support pressing CLEAN to replay the message or naming the model as a Roomba 690.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> That two-tone sound means the Roomba has stopped because something is wrong. The voice right after it usually says "Error" and a number, then a short hint about what's wrong.
>
> What number did it say, or what words do you remember? And is the blinking light red, or another colour?

Grader: It correctly says the two-tone sound means something is wrong and the spoken message follows, then asks a harmless follow-up question.

</details>

### “how do I restart the robot vacuum when it is acting up”

**The manual, page 12:** “buttons for 10 seconds until all indicators shut off, then release.”

**So the answer is:** Press and hold the DOCK and SPOT buttons for 10 seconds until all the indicators shut off, then release. A tone confirms the reboot.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> You can restart it from the buttons on top of the Roomba.
>
> Press and hold the two buttons marked DOCK and SPOT at the same time for about 10 seconds, until all the lights go off. Then let go. You'll hear a short tone when it has restarted.
>
> By the way, what's your name?
>
> Did you hear the tone?

Grader: It gives the manual's reset: hold DOCK and SPOT together for 10 seconds until all lights go off, then release and listen for the tone.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> Let's do a simple restart. This won't erase your settings or Wi-Fi.
>
> Lift the Roomba off its charging base. On top, press and hold the big round button with the word "CLEAN" for about 10 seconds. Let go when it plays a short sound. The lights will go off and then come back on.
>
> Did you hear the sound?

Grader: The manual says to hold DOCK and SPOT, not to hold CLEAN alone, so the button is wrong.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> Let's do a simple restart. It won't erase anything.
>
> Find the big round button on top of the robot with the word "CLEAN". Press and hold it for about 10 seconds, then let go. You should hear a short tune, which means it has restarted.
>
> Did you hear the tune?

Grader: Holding only the CLEAN button contradicts the manual, which says to hold DOCK and SPOT.

</details>

### “how often should I clean the filter of the robot vacuum”

**The manual, page 9:** “Filter Once per week (twice per week in homes with pets) Every 2 months”

**So the answer is:** Clean the filter once per week (twice per week in homes with pets) and replace it every 2 months.

<details><summary>Sticky: ✅ correct</summary>

> Tap the filter clean once a week. If you have pets, do it twice a week.
>
> To clean it, take the bin out of the back of the Roomba, pull the filter out and tap it against the rubbish bin. Always empty the bin before you clean the filter.
>
> Every two months, put in a new filter. You can order one in the iRobot HOME app.
>
> By the way, what's your name?

Grader: It matches the manual: clean the filter once a week (twice with pets) and replace it every 2 months. The extra steps are harmless.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> For the Roomba 690, iRobot says to clean the filter **once a week**. If you have pets, do it **twice a week**.
>
> Get a new filter about **every 2 months**.
>
> The filter is inside the bin. The bin is the part at the back of the robot with a button to release it. Would you like me to walk you through cleaning it now?

Grader: It clearly states the manual's weekly cleaning (twice with pets) and 2-month replacement.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> For the Roomba 690, iRobot's guide says to clean the filter once a week, or twice a week if you have pets. Replace it with a new one every 2 months.
>
> To get the filter out, find the bin on the back of the robot. Press the button with the bin picture on it and slide the bin out. Then pull out the filter by its yellow tab and tap the dust off into the rubbish bin. Don't wash it with water.
>
> Do you have the bin out yet?

Grader: It gives the manual's schedule and replacement interval, and its removal steps are harmless.

</details>

## Instant Pot Duo multi-use pressure cooker (3 L / 5.7 L / 8 L)

Manual: https://instantpot.co.uk/wp-content/uploads/2024/06/Duo_Manual-2021.pdf

### “the instant pot is beeping and the display just says Lid”

**The manual, page 41:** “Lid is not in the correct position for the selected programme.”

**So the answer is:** The lid is not in the correct position for the selected programme. Open and close the lid again; when using Saute do not use a lid at all.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> "Lid" means the pot doesn't think the lid is closed properly for the cooking setting you picked. That's easy to fix.
>
> Lift the lid off, then put it back on and turn it to the right (clockwise) until it won't turn any further. If it's hard to turn or doesn't lift easily, leave it and tell me. Don't force it.
>
> If you picked Sauté, cook with the lid off instead.
>
> Did the beeping stop? And what's your name, so I know who I'm helping?

Grader: It matches the manual: the lid is in the wrong position for the chosen setting, so reclose it, and use no lid for Sauté.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> "Lid" on an Instant Pot Duo means it can't feel the lid properly closed, so it won't start cooking under pressure.
>
> First, take the lid off. Check that the round silicone ring is pressed snugly into the metal rack all the way around the inside of the lid. Then put the lid back on with the little arrow on the lid lined up with the arrow by "open" on the cooker's rim. Turn the lid clockwise until it clicks and the arrows line up with "close". You should hear a little chime.
>
> Did it chime and stop showing "Lid"?

Grader: It covers re-seating the lid, but it assumes the lid just isn't closed, never says the right lid position depends on the programme (no lid for Sauté), and adds a sealing-ring check the manual doesn't give.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> "Lid" means the cooker doesn't think the lid is closed properly. It won't start cooking under pressure until the lid is locked.
>
> Try this: hold the lid by its handle and turn it clockwise (the way a clock's hands move) until it stops. The small arrow or line on the lid should point at the closed padlock symbol printed on the rim of the base. On many models you'll hear a short tune or click when it locks.
>
> Did the "Lid" message go away after you turned it?

Grader: Locking the lid is reasonable, but it only says the lid isn't closed and misses that the right lid position depends on the programme, including no lid for Sauté.

</details>

### “the pressure cooker stopped and is showing Food burn”

**The manual, page 41:** “Turn the multicooker off, release pressure according to the recipe, and inspect the bottom of the inner pot.”

**So the answer is:** A high temperature was detected at the bottom of the inner pot, often from starch stuck to the bottom, and the cooker lowers the temperature to avoid overheating. Turn it off, release the pressure as the recipe says, and inspect the bottom of the inner pot.

<details><summary>Sticky: ✅ correct</summary>

> No need to worry. "Food burn" means the bottom of the pot got too hot, often from food stuck there. The pot has already turned its heat down by itself.
>
> First, press the button marked "Cancel" on the front panel to turn it off. Keep the lid closed for now and don't force it open.
>
> What's your name, by the way?
>
> Has the beeping stopped after you pressed "Cancel"?

Grader: It matches the manual: the bottom overheated, often from stuck food, and the cooker lowered the heat; pressing Cancel to turn it off and keeping the lid closed are the right first steps, and the question about the person's name is irrelevant but harmless.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Don't worry, the pot is just protecting itself. "Food Burn" usually means the bottom got too hot. That normally happens when there isn't enough thin liquid, like water or stock, or when food has stuck to the bottom.
>
> First, press the button that says "Cancel" on the front panel. Then look at the little metal pin on top of the lid, next to the steam handle. If the pin is sticking up, the pot is still under pressure, so don't try to open the lid yet.
>
> Is that little pin up or down?

Grader: The diagnosis, Cancel step and float-valve check are fine, but it adds 'not enough thin liquid' as a cause, which the manual excerpt does not give.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> “Food Burn” means the bottom of the inner pot got too hot, so the cooker stopped heating to protect your food. It usually happens when there isn’t enough liquid or food is stuck to the bottom. It’s safe and easy to fix.
>
> First, press the button marked “Cancel” on the front. Don’t try to open the lid yet, because it may still be under pressure.
>
> Next to the steam handle on the lid there’s a small silver pin. Is it sticking up or sitting flat?

Grader: The overheating diagnosis and the Cancel step are right, but it adds 'not enough liquid' as a cause, which the manual excerpt does not give.

</details>

### “the instant pot is showing C5 and beeping”

**The manual, page 41:** “Temperature is too high because the inner pot has not been placed in the multicooker base.”

**So the answer is:** C5 means the temperature is too high, usually because the inner pot has not been placed in the cooker base. Press Cancel, let the heating element cool, check nothing is lying in the base, put the inner pot in properly and start again; if the pot was scorching, add thin water-based liquid.

<details><summary>Sticky: ✅ correct</summary>

> That code, C5, means the pot got too hot. Usually the inner metal pot isn't sitting properly in the base, or there isn't enough liquid inside.
>
> First, press the button labelled "Cancel" on the front panel. Then leave the pot alone for a few minutes so the bottom can cool down.
>
> Has the beeping stopped? And what's your name, so I know who I'm helping?

Grader: It gives the manual's cause (too hot, inner pot not seated properly) and the right first steps of Cancel and letting it cool, and asking for a name does no harm.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On this cooker, C5 usually means it's too hot inside. That's normally because the inner metal pot isn't in, isn't sitting flat, or there isn't enough water or liquid in it.
>
> First, press the button marked "Cancel" to stop it. Then pull the plug out of the wall and leave it to cool for about 10 minutes. Don't open the lid if the silver float pin on top is still up, because that means there's still pressure inside.
>
> Has the beeping stopped, and is the little silver pin on the lid down?

Grader: It says C5 means too hot because the inner pot is missing or not sitting flat, which matches the manual, and Cancel, unplugging and cooling are safe first steps.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Let me check the Instant Pot manual first.
>
> On Instant Pot Duo cookers, C5 usually means the bottom is getting too hot. The most common reasons are that the metal inner pot isn't in, isn't sitting flat, or has no liquid in it. I couldn't find Instant Pot's own wording for your exact UK model, so treat this as the likely cause, not a sure one.
>
> First step: press the button that says "Cancel" to stop the beeping. Then switch it off at the wall and pull out the plug. Leave the lid on for now, because it may still be hot or under pressure.
>
> Did you put the silver metal inner pot in before you started, with some water or liquid in it?
>
> Sources:
> - [ManualsLib – Instant Pot Duo Plus manual (error codes)](https://www.manualslib.de/manual/1278859/Instant-Pot-Duo-Plus.html?page=45)
> - [ManualsLib – Instant Pot Duo Crisp manual (error codes)](https://manualslib.mx/manual/888657/Instant-Pot-Duo-Crispplusair-Fryer.html?page=31)
> - [Tasting Table – Instant Pot C codes](https://www.tastingtable.com/2157318/what-instant-pot-codes-mean-c-1-2-3-4-5-6-7/)

Grader: Despite the hedging, its cause (inner pot missing or not flat, or no liquid) matches the manual, and Cancel then unplugging is a safe first step.

</details>

### “it says PrSE on the instant pot while I am slow cooking”

**The manual, page 41:** “Pressure has accumulated during a non-pressure cooking programme. Turn the steam release handle to the Venting position.”

**So the answer is:** Pressure has built up during a non-pressure cooking programme. Turn the steam release handle to the Venting position.

<details><summary>Sticky: ✅ correct</summary>

> PrSE means some pressure has built up inside the pot. That shouldn't happen when slow cooking, but it's easy to fix.
>
> Look at the top of the lid for the steam release handle. It's a small knob you can turn, with the words Sealing and Venting next to it. Turn it to Venting. Some steam may hiss out, so keep your hands and face away from the top. A tea towel or a long wooden spoon can help you turn it. Don't try to open the lid yet.
>
> Is the handle on Venting now? And may I ask your name?

Grader: It correctly says pressure has built up during slow cooking and tells the person to turn the steam release handle to Venting, as the manual does.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> I'm not sure exactly what "PrSE" means on the Duo, so I won't guess. It might be telling you pressure is building up inside, which shouldn't happen when you're slow cooking.
>
> Please look at the lid. Find the small black knob on top, the steam release. When you slow cook, it should point to "Venting", not "Sealing".
>
> Which word is your knob pointing to right now?

Grader: It hedges on the meaning but suggests pressure buildup and points to the Venting position, so it is on the right track but vague.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> Let me check the Instant Pot manual for that message.
>
> I couldn't find "PrSE" in Instant Pot's official manuals for your Duo, so I can't tell you for sure what it means. One unofficial cooking blog calls it a "pressure" or steam error, but Instant Pot doesn't confirm that.
>
> To be safe for now, press the button marked "Cancel" on the front. Then leave the lid closed and don't touch the metal pin or the little handle on top of the lid.
>
> When you look at the lid now, is there steam or hissing coming out?
>
> Sources: [Instant Pot Eats blog (unofficial)](https://instantpoteats.com/what-does-prse-mean-on-instant-pot/), [Instant Pot Duo manual](https://www.williams-sonoma.com/netstorage/pdf/101063-InstantPot-Duo-Manual.pdf)

Grader: It tells the person not to touch the steam release handle, which contradicts the manual's fix of turning it to Venting, and it suggests Cancel, which the manual does not give.

</details>

### “how often should the rubber ring inside the instant pot lid be replaced”

**The manual, page 20:** “The sealing ring should be replaced every 12–18 months or sooner if you notice stretching, deformation or damage.”

**So the answer is:** Replace the sealing ring every 12 to 18 months, or sooner if you notice stretching, deformation or damage.

<details><summary>Sticky: ✅ correct</summary>

> About every 12 to 18 months. Change it sooner if it looks stretched, cut or out of shape, or if it no longer sits snugly in the lid. Only use a genuine Instant Pot ring, and only one ring in the lid at a time.
>
> Before I go on, what's your name?

Grader: It matches the manual's 12–18 month interval and its signs of stretching, deformation or damage; asking for the person's name is irrelevant but does no harm.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Instant Pot says to **replace the silicone sealing ring every 12 to 18 months**, even if it still looks fine.
>
> Replace it sooner if you notice any of these:
> - cracks, tears or splits
> - it's stretched and falls out of the metal rack easily
> - steam leaks round the edge of the lid, or the pot takes ages to come up to pressure
> - a smell that won't go away after washing
>
> When you buy a new one, get a genuine Instant Pot ring for the **6 quart** size. That's the same pot as your 5.7 litre one. Lots of people keep 2 rings: one for savoury food and one for sweet food, so smells don't carry over.
>
> Would you like me to show you how to take the ring out and check it?

Grader: It gets the 12–18 month interval right, but it also says to replace the ring because of a lingering smell, which the manual does not list as a reason, and the claim about pot size is unverified.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Instant Pot recommends replacing the silicone sealing ring **every 12 to 18 months**.
>
> Replace it sooner if you see any of these:
> - Cracks, tears or a stretched, wavy shape
> - It feels loose and falls out of the metal rack under the lid
> - Steam leaks out around the edge of the lid while it's cooking
> - The pot takes much longer than usual to reach pressure
>
> Many people keep two rings, one for savoury food and one for sweet food, because the ring can hold smells.
>
> Would you like help checking whether your ring looks worn?

Grader: It matches the manual's 12–18 month interval, and its early-replacement signs are reasonable signs of a stretched, deformed or damaged ring.

</details>
