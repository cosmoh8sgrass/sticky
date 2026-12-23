# 40 questions, 120 replies, every grade

Made by `node eval/report.mjs --answers` from [`results/grounding-202612231615.json`](results/grounding-202612231615.json). 

Each question has a passage from the maker's manual, with its page. A separate agent saw the three replies shuffled and without names, and graded them against that passage. Its reason stands under each grade. If you think a grade is wrong, please open an issue.

| | ✅ correct | 🟡 partly | ❌ wrong | ⚪ said it did not know |
|---|---|---|---|---|
| Sticky | 36 | 4 | 0 | 0 |
| Same model, no tools | 10 | 18 | 9 | 3 |
| Same model, with web search | 21 | 14 | 5 | 0 |

## Epson L3250/L3251

Manual: https://files.support.epson.com/docid/cpd6/cpd60185.pdf

### “the paper light on the printer keeps blinking and nothing is printing”

**The manual, page 159:** “Paper is jammed in the product. Remove the jammed paper”

**So the answer is:** A flashing paper light means paper is jammed inside the printer. Remove the jammed paper, then press the B&W or colour copy button to clear the error.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Hi Asha. A blinking paper light usually means a sheet of paper is stuck inside the printer.
>
> First, look at the slot on the back where the paper goes in, and at the front where pages come out. If you see a sheet sticking out, hold it with both hands and pull it out slowly so it doesn't tear.
>
> Did you find a stuck sheet?

Grader: It correctly says the blinking light means a paper jam, and checking for a visible sheet and pulling it out gently matches the manual's 'remove the jammed paper'.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> That blinking paper light usually means the printer thinks it has no paper, or a sheet is stuck.
>
> Let's check the paper first. Look at the back of the printer, at the slot sticking up at the top where the paper stands. Is there paper in it, and is it pushed all the way down into the slot?

Grader: It mentions a jam, but it also offers 'no paper' as a cause the manual does not give, and its first step checks paper loading instead of looking for a jam.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On this printer, a blinking paper light usually means a sheet of paper is stuck inside.
>
> First, look inside the slot at the front where the paper comes out, and in the paper holder at the back. If you can see a sheet stuck in there, hold it with both hands and pull it out slowly so it doesn't tear.
>
> Can you see any paper stuck in the printer?

Grader: It correctly says the light means stuck paper and tells the person to find and gently remove the sheet, as the manual says.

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

Grader: It matches the manual's diagnosis and gives the reference step of opening the front cover to remove stuck paper or packing material.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> When all the lights flash together on this printer, it usually means a general error. Often a bit of paper or something small is stuck inside. If it keeps coming back, Epson support may need to look at it, but let's try the simple fix first.
>
> First, turn the printer off. Press the button with the power symbol (a circle with a line at the top) on the front panel and wait until all the lights go out. If that doesn't work, unplug the power cable from the back of the printer.
>
> Are all the lights off now?

Grader: It is on the right track about something being stuck, but 'general error' and 'something small' are vague and it never mentions the protective packing material.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Epson's guide for your L3250 says that when all the lights flash together, something is usually stuck inside the printer. It's often a piece of paper, or leftover orange tape or foam from the box.
>
> First step: press the power button (the round one with the ⏻ symbol) to turn the printer off. Then gently lift the top part of the printer, where the scanner glass is, so you can see inside. Look for any paper, or any orange tape or packing foam. If you find something, pull it out slowly. Don't touch the white flat cable or the ink tubes.
>
> Did you find anything stuck inside?
>
> Source: [Epson L3250 – Product Light Status](https://files.support.epson.com/docid/cpd6/cpd60185/source/troubleshooting/reference/l3250/problem_light_status_l3250.html)

Grader: It matches the manual (paper or packing material stuck inside), and turning the printer off before looking inside is a harmless first check.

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

Grader: It gets the ink pad diagnosis right and passes the person on for support, but it adds a step about pressing a copy button to keep printing that the manual does not give.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> I'm not 100% sure what this light pattern means on the L3250. When both lights blink together, it's often a stuck piece of paper or another small problem inside, so let's try the safe fix first.
>
> Press the power button (the round one with the ⏻ symbol) to turn the printer off. Lift the top part where you put documents to scan, and look inside for any paper or small bits. If you see some, pull it out slowly. Then close the top and turn the printer back on.
>
> After it turns back on, are both lights still blinking?

Grader: It blames stuck paper, but the manual says the ink pad is nearing or at the end of its service life.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> I'll check Epson's manual for this exact model.
>
> On the L3250, the ink light and paper light blinking at the same moment means a small sponge inside called the "ink pad" is almost full. It soaks up leftover ink. Epson's manual says you can't replace it at home, so an Epson service centre has to do it. If the printer is still under warranty, the repair should be free.
>
> If the two lights take turns blinking instead, it means something slightly different. Have a look so we know which one you have.
>
> You can keep printing for a little while. Press the button with the black-and-white diamond symbol (B&amp;W copy) to clear the lights.
>
> Did the lights stop blinking after you pressed it?
>
> Source: [Epson L3250 light guide](https://files.support.epson.com/docid/cpd6/cpd62154/source/troubleshooting/reference/l3250/problem_light_status_l3250.html)

Grader: It gets the ink pad diagnosis right and sends the person to Epson service, but it adds things the manual does not give: pressing B&W copy to clear the lights, keeping on printing, and a free warranty repair.

</details>

### “both the wifi lights on the printer are flashing and it wont print from my phone”

**The manual, page 159:** “A Wi-Fi connection error has occurred. Press the Wi-Fi button to clear the error and try again.”

**So the answer is:** A Wi-Fi connection error has occurred. Press the Wi-Fi button on the printer to clear the error and try connecting again.

<details><summary>Sticky: ✅ correct</summary>

> Something went wrong with the Wi-Fi connection.
>
> Press the Wi-Fi button on the control panel to clear the error. Then try printing again.
>
> Did that help?

Grader: It names the Wi-Fi connection error and gives the manual's fix: press the Wi-Fi button to clear it and try again.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> That sounds frustrating. Let's sort it out one step at a time.
>
> On the front of the printer, next to the Wi-Fi button, there are two small lights: one green and one orange.
>
> Are they flashing at the same time, or taking turns (green, then orange, then green)?

Grader: It only asks a question about how the lights flash, never gives the Wi-Fi error diagnosis or the button fix, and its light colours are not in the manual excerpt.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Epson's manual for the L3250 says that when both Wi-Fi lights flash, the printer has lost its Wi-Fi connection.
>
> The first thing to try: on the printer's front panel, find the button with the Wi-Fi symbol (the curved lines like a fan). Press it once, then let go. The lights should stop flashing.
>
> Did the lights stop flashing after you pressed it?
>
> Source: [Epson L3250 manual, light meanings](https://files.support.epson.com/docid/cpd6/cpd60185/source/troubleshooting/reference/l3250/problem_light_status_l3250.html)

Grader: It says this is a Wi-Fi connection error and tells them to press the Wi-Fi button, which is what the manual says.

</details>

### “how do I know when to fill more ink in the printer”

**The manual, page 123:** “When the ink level is below the lower line on an ink tank, you need to refill it.”

**So the answer is:** Look at the ink tanks from time to time. Refill a tank when its ink level is below the lower line, and fill it up to the upper line; printing with ink below the lower line can damage the printer.

<details><summary>Sticky: ✅ correct</summary>

> Hi Asha! You can see the ink yourself. Look at the four see-through ink tanks on the front of the printer: black, cyan (blue), magenta (pink) and yellow.
>
> Each tank has two lines on it. If the ink in any tank is below the lower line, it's time to fill that one up to the upper line. Use real Epson ink bottles made for this printer. Please don't keep printing when the ink is that low, because it can damage the printer.
>
> Can you see the ink tanks and the two lines on them?

Grader: It matches the manual and the reference answer: refill when the ink is below the lower line, fill to the upper line, and printing at that level can damage the printer.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> The easiest way is to look at the ink tanks yourself.
>
> Look at the front right side of the printer. You'll see 4 small see-through windows, one for each colour: black, cyan (blue), magenta (pink) and yellow.
>
> Each window has a thin line printed near the bottom. When the ink in any tank gets close to that bottom line, it's time to fill that colour. Don't wait until it's empty.
>
> Can you see the 4 windows, and does any colour look low?

Grader: It is on the right track but vague: it describes only one line, says to refill when the ink is 'close to' it, and 'don't wait until it's empty' misses the warning about the lower line.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Look at the front of the printer. On the right side there is a see-through window with 4 small ink tanks: black, cyan (blue), magenta (pink) and yellow.
>
> Each tank has two lines printed on it. When the ink in any tank gets down to the bottom line, it's time to fill that colour. Don't let it go below that line.
>
> Can you see the 4 tanks and the lines on them?

Grader: It says to refill when the ink reaches the bottom line and not to let it drop below, which matches the manual.

</details>

## TP-Link Archer C6/Archer A6

Manual: https://static.tp-link.com/upload/manual/2022/202206/20220607/1910013208_Archer%20C6(US)_UG_V1.pdf

### “the internet light on the wifi router has turned orange and nothing is loading”

**The manual, page 9:** “Internet port is connected, but the internet service is not available.”

**So the answer is:** An orange Internet light means the cable in the router's Internet port is connected but internet service is not available. Green would mean the internet is working.

<details><summary>Sticky: ✅ correct</summary>

> The router is connected to the modem, but no internet service is coming through.
>
> Press the Power On/Off button on the back of the router and switch off the modem too. Leave both off for 1 minute. Switch the modem on first and wait about 2 minutes until its cable or Internet light is solid. Then press the router's Power On/Off button and wait another 1 or 2 minutes.
>
> Did that help?

Grader: It matches the manual (connected, but no internet service), and its power-cycle step is a harmless first check.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On this router, an orange internet light usually means the router is getting a signal through its cable but can't reach the internet. Most often the problem is the box from your internet company, not the router.
>
> Let's restart both boxes:
>
> 1. Unplug the power cable from the internet company's box (the modem, which is often grey or white). Also unplug the power cable from the TP-Link router.
> 2. Wait 1 full minute.
> 3. Plug the modem back in first. Wait until its lights stop blinking, which takes about 2 minutes.
> 4. Plug the TP-Link back in and give it 2 minutes.
>
> When it's back on, what colour is the internet light now: green or orange?

Grader: It matches the manual (cable connected but no internet service), suggests restarting both boxes as a harmless first check, and asks about green, the right colour for working internet.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> An orange internet light on the Archer C6 means the router is connected to the cable, but it isn't getting internet from your internet company. This is usually a problem with the line or the modem, not with your Wi-Fi.
>
> First, try turning everything off and on again:
>
> 1. Find the box your internet company gave you, if you have one. It's often called the modem or ONT. Unplug its power cable.
> 2. Unplug the power cable from the TP-Link router too.
> 3. Wait one full minute.
> 4. Plug the internet company's box back in first. Wait about 2 minutes, until its lights stop blinking.
> 5. Then plug the TP-Link back in and wait another 2 minutes.
>
> After that, is the internet light on the TP-Link white or still orange?

Grader: The diagnosis and restart step are right, but it says the working light is white when the manual says green.

</details>

### “the power light on the router keeps flashing, can I switch it off and on again”

**The manual, page 8:** “The system is starting up or the firmware is being upgraded. Do not disconnect or power off your router.”

**So the answer is:** A flashing Power light means the router is starting up or its firmware is being upgraded. Do not disconnect it or power it off; wait until the light stays on.

<details><summary>Sticky: ✅ correct</summary>

> Hi Asha. Please don't switch it off yet. A flashing Power light means the router is starting up, or it is updating itself. Switching it off during an update could break it.
>
> Leave it alone for a few minutes and let it finish. The Power light is the first light on the left, on the front.
>
> After a few minutes, is the Power light steady now, or is it still flashing?

Grader: It matches the manual: the light means starting up or updating, so don't switch it off and wait for it to finish.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Yes, restarting is safe. First wait 5 minutes to see if the light stops flashing by itself. A flashing power light on TP-Link routers usually means it is starting up or updating, and switching it off during an update can damage it. I'm not 100% sure what it means on your exact model.
>
> If it is still flashing after 5 minutes, press the round button marked "Power On/Off" on the back to switch it off. If you can't find that button, pull the power plug out instead. Wait 30 seconds, then switch it back on.
>
> Is the light still flashing after 5 minutes?

Grader: It gets the meaning right, but it says restarting is safe and tells them to switch the router off after 5 minutes, which goes against the manual's warning not to power it off.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Yes, you can. But first, think about how long it has been flashing.
>
> On TP-Link routers, a flashing power light usually means the router is starting up or installing an update. Switching it off during an update can damage it. I couldn't find the Ver 4.0 manual to confirm this for your exact model.
>
> If it has only been flashing for a few minutes, wait about 10 more minutes. If it's still flashing after that, press the round "Power On/Off" button on the back. Wait 30 seconds, then press it again. You can also pull the plug out and put it back in.
>
> How long has the light been flashing?
>
> Sources:
> - [TP-Link: what the router lights mean](https://www.tp-link.com/ae/support/faq/3334/)
> - [TP-Link Archer A20 guide (flashing light during update)](https://tp-link.com/us/user-guides/Archer-A20_V1/chapter-1-get-to-know-about-your-router)
> - [TP-Link Community: Archer C6 power light flashing](https://community.tp-link.com/en/home/forum/topic/265430)

Grader: It gets the meaning of the light right, but it says yes and tells them to power-cycle the router if it keeps flashing, which the manual says not to do.

</details>

### “both the wifi lights on the router have gone off and nobody can connect”

**The manual, page 13:** “If the 2.4G LED and 5G LED are off, press and hold the WPS/Wi-Fi button on the back for more than 5 seconds.”

**So the answer is:** The Wi-Fi has been switched off. Press and hold the WPS/Wi-Fi button on the back of the router for more than 5 seconds; both Wi-Fi lights should turn solid on.

<details><summary>Sticky: ✅ correct</summary>

> The router's Wi-Fi is switched off, so phones and tablets cannot connect wirelessly.
>
> Press and hold the WPS/Wi-Fi button on the back of the router for more than 5 seconds, then let go. Both the 2.4 GHz and 5 GHz lights on the front should come on and stay on.
>
> Did that help?

Grader: It matches the manual exactly: Wi-Fi is off, so hold the WPS/Wi-Fi button for more than 5 seconds until both lights come on.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> That usually means the Wi-Fi has been switched off, often by someone bumping a button on the back.
>
> Turn the router around and look along the back for a small button with "Wi-Fi" printed on or next to it. It may also say "WPS". Press and hold it for about 2 seconds, then let go. I'm not sure of the exact hold time on your model, so if nothing happens, try holding it a bit longer, around 5 seconds.
>
> After that, do the two Wi-Fi lights on the front come back on?

Grader: The diagnosis is right, but it first says to hold the button for 2 seconds, which the manual does not support, and only suggests about 5 seconds if that fails.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Let me check the manual for this exact model.
>
> Both Wi-Fi lights going off at once usually means the router's Wi-Fi was switched off, often by someone bumping the button on the back. That's easy to fix.
>
> Look at the back of the router for a small round button marked "WPS" or "Wi-Fi", or with a little Wi-Fi symbol. Press and hold it for about 5 seconds, then let go. Within a minute, both Wi-Fi lights on the front should come back on.
>
> Don't hold the button marked "Reset". It wipes all the router's settings.
>
> I couldn't find the official guide for Version 4. Guides for other versions of the C6 say to hold for 3 to 5 seconds, so 5 seconds is the safe choice.
>
> Did the two Wi-Fi lights come back on?
>
> Sources: [TP-Link Archer C6 guide](https://www.tp-link.com/bd/document/27530/), [Archer A6 &amp; C6 V2 guide](https://www.tp-link.com/us/user-guides/Archer-A6&amp;C6_V2/chapter-1-get-to-know-about-your-router), [Archer C6 quick start guide](https://media.dustin.eu/media/d200001001321911/archer-c6-quick-start-guide.pdf)

Grader: It correctly says the Wi-Fi was switched off and gives the manual's fix (hold the WPS/Wi-Fi button about 5 seconds), though the manual says more than 5 seconds; the Reset warning is a harmless extra.

</details>

### “I forgot the wifi password, where can I find it”

**The manual, page 83:** “The default wireless password is printed on the label of the router.”

**So the answer is:** The default Wi-Fi password is printed on the label of the router. If it was changed, connect a computer to the router with an Ethernet cable, log in at http://tplinkwifi.net and open Wireless to see or reset it.

<details><summary>Sticky: ✅ correct</summary>

> Hi Asha! The Wi-Fi name and password are printed on a small label underneath the router.
>
> Gently tip the router up, or slide your phone under it and take a photo, and look for the words "SSID" (that's the Wi-Fi name) and "Wireless Password". Please don't send me the password. Keep it for yourself.
>
> Can you see the label underneath?

Grader: It says the password is printed on the router's label, as the manual does, and checking under the router is a harmless first step.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> Turn the router over and look at the sticker on the bottom. Look for the words "Wireless Password/PIN". The code printed next to it is the original Wi-Fi password. Next to "SSID" you'll see the Wi-Fi name it goes with.
>
> That code only works if nobody changed the password after the router was set up. If it was changed, there are other ways to find it.
>
> Can you find that sticker and read the line that says "Wireless Password/PIN"?

Grader: It points to the label for the default password, as the manual does, and rightly warns that this only works if nobody changed it.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Turn the router over and look at the white sticker on the bottom. Next to the Wi-Fi name, which starts with "TP-Link_", you'll see a line called "Wireless Password/PIN". That's the default password. It's usually 8 digits.
>
> This only works if nobody has changed the password since the router was set up. If someone has, there are other ways to find it.
>
> Do you see that sticker with "Wireless Password/PIN" on it?

Grader: The key fact matches the manual, but it adds details the manual doesn't give (a white sticker, a name starting with "TP-Link_", usually 8 digits), which could confuse her if they don't match her router.

</details>

### “wifi is connected but the internet is not working, how should I restart the router properly”

**The manual, page 86:** “Power off your modem and router, and leave them off for 1 minute.”

**So the answer is:** Power off both the modem and the router and leave them off for 1 minute. Power on the modem first and wait about 2 minutes until its light is solid, then power on the router and wait another 1 or 2 minutes.

<details><summary>Sticky: 🟡 partly</summary>

> Hi Asha, we can restart it together, one step at a time.
>
> First, look at the light on the far left of the router's front, the Power light. If it's flashing, please wait and don't touch anything yet. That means the router may be updating.
>
> If it's steady, switch off both the router and the modem (the box the router's cable goes into). The router has a button on the back marked Power On/Off. Then leave both off for 1 full minute.
>
> Are both boxes off now, with all their lights dark?

Grader: Switching off both the modem and the router for 1 minute matches the manual, but its claim that a flashing Power light means an update is not in the manual.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Let's restart it the safe way.
>
> On the back of the router, find the round black button labelled **Power On/Off**. Press it once to turn the router off. All the lights on the front should go dark.
>
> Don't press anything that says **Reset**. That can wipe all your Wi-Fi settings.
>
> Once the lights are off, wait a full minute before you do anything else.
>
> Are all the lights on the front off now?

Grader: Turning the router off and waiting a full minute matches the manual, but it leaves out powering off the modem too.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> Restarting it is easy. Don't press the small "Reset" button on the back, because holding it erases all your settings.
>
> First step: find the black power cable going into the back of the router. Pull it out of the router or out of the wall socket. Leave it unplugged for 30 seconds, then plug it back in.
>
> Wait about 2 minutes for the lights on the front to come back on.
>
> Is the internet working now?

Grader: It unplugs only the router for 30 seconds, which goes against the manual's instruction to power off both the modem and the router for 1 minute.

</details>

## LG FHP1209*5* / FHP1208*5* / FHP1207*5*

Manual: https://gscs-b2c.lge.com/open/downloadFile?fileId=Uo8XltTTCYgIJiSWdnFm2g

### “the washing machine is showing OE and wont drain”

**The manual, page 43:** “Drain hose is kinked or clogged. Water in the appliance does not drain or drains slowly.”

**So the answer is:** OE is a water outlet (drain) error: the drain hose is kinked or clogged, or the drain filter is clogged. Clean and straighten the drain hose and clean the drain filter.

<details><summary>Sticky: ✅ correct</summary>

> The water is not draining out, or is draining slowly. The drain hose or the drain filter may be blocked.
>
> Find the drain hose that comes out of the back of the machine. Straighten any bends or kinks, clear anything that is blocking or squashing it, and make sure it is not higher than 100 cm above the floor.
>
> Did that help?

Grader: It matches the manual's drain problem and kinked or clogged hose, and straightening the hose is the manual's own fix; the 100 cm height check is harmless.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> On LG washers, OE means the water can't drain out. Most of the time it's a blocked filter, and you can usually clean it yourself.
>
> First, press the Power button to turn the machine off, then pull the plug out of the wall. If it was running a hot wash, leave it for about 30 minutes so the water inside cools down.
>
> While you wait, get a few old towels and a low, flat dish like a baking tray. Water will come out at floor level.
>
> Is it unplugged now?

Grader: It correctly says the water can't drain and the safety prep is harmless, but it blames only the filter and never mentions the kinked or clogged drain hose the manual gives.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On your LG, OE means the water can't drain out. The usual causes are a squashed drain hose or a blocked little filter near the bottom of the machine.
>
> Let's start with the easy one. Turn the washer off, pull out the plug, and don't open the door yet. There may still be water inside, and it could be hot.
>
> Then pull the machine a little way from the wall and look at the grey drain hose coming out of the back. Make sure it isn't bent sharply, squashed, or pinned behind the machine.
>
> Is the hose straight, or did you find a bend?
>
> Sources: [LG OE help](https://www.lg.com/uk/support/product-support/troubleshoot/help-library/cs-CT00008362-1401019333910/), [LG OE error guide](https://www.lg.com/ro/suport/ajutor-produs/CT20202035-1401019333907-others)

Grader: It names the drain problem and the hose and filter causes, and its first step of checking the drain hose for bends matches the manual.

</details>

### “washing machine stopped with UE on the display and the clothes are still dripping wet”

**The manual, page 43:** “rearrange the load to allow proper spinning. Close the door and press Start/Pause button.”

**So the answer is:** UE is an unbalance error. Rearrange the clothes evenly (or add 1 or 2 similar items if the load is very small), close the door and press Start/Pause; it can take a few moments before it spins.

<details><summary>Sticky: ✅ correct</summary>

> The washing is bunched up, so the machine cannot spin it evenly.
>
> Open the door and spread the washing out evenly in the drum. Close the door and press Start/Pause. The door has to lock before the machine can spin, so it may take a few moments to start spinning.
>
> Did that help?

Grader: It correctly says the load is bunched up and gives the manual's fix: rearrange evenly, close the door and press Start/Pause.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> UE on LG washers means the load is unbalanced. The clothes probably bunched up on one side, so the machine stopped spinning to protect itself. Nothing is broken.
>
> Here's the first step. Wait until the little lock light on the display goes off, then open the door. Pull the wet clothes apart and spread them evenly around the drum. If it's one big heavy item, like a blanket or a bath mat, add a couple of towels with it so the weight is balanced.
>
> Is the door open now?

Grader: It correctly calls UE an unbalanced load, and spreading the clothes evenly (adding towels to a single heavy item) matches the manual's 'rearrange the load'.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> On LG washers, "UE" means the clothes got bunched up on one side. The machine then can't spin safely, so it stops before spinning out the water. Nothing is broken.
>
> First step: press the "Power" button to turn the machine off. Wait about a minute, then open the door. If you see water still sitting at the bottom of the drum behind the glass, keep the door shut for now and tell me.
>
> When the door is open, are the clothes in one big lump, or is there one heavy thing like a bath mat or jeans?

Grader: The diagnosis is right, but its first step is to turn the machine off, which the manual doesn't say and which cancels the cycle that the manual's fix (press Start/Pause) would continue.

</details>

### “LE is showing on the washing machine and the drum is not moving”

**The manual, page 44:** “Let the appliance wait for 30 minutes until the motor is cooled down and then, restart the cycle.”

**So the answer is:** LE is a motor locked error caused by an overload in the motor. Leave the machine for 30 minutes so the motor cools down, then restart the cycle.

<details><summary>Sticky: ✅ correct</summary>

> The motor was overloaded and needs to cool down.
>
> Leave the machine alone for 30 minutes so the motor can cool down. Then press Start/Pause to restart the cycle.
>
> Did that help?

Grader: It states the manual's fix exactly: let the overloaded motor cool for 30 minutes, then restart the cycle.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> On LG washers, "LE" usually means the motor is locked and can't turn the drum. Often the load is too heavy, or something is stuck. A simple reset often clears it.
>
> First, press the "Power" button to turn the machine off. Then pull the plug out of the wall socket and leave it unplugged for 10 minutes.
>
> While you wait, look through the round glass door. Can you see water inside the drum?

Grader: It gets the locked-motor diagnosis right, but it suggests a 10-minute unplug reset instead of the manual's 30-minute motor cool-down.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On LG washers, LE means the motor is overloaded or stuck. The usual causes are too much laundry, the machine running several washes in a row, or something like a coin jammed by the drum. I couldn't find the manual for your exact model, so this is LG's general advice for its front-load washers.
>
> First step: press the "Power" button to turn it off, then pull the plug out of the wall. Leave it off for 30 minutes so the motor can cool down.
>
> Is the machine full of a big or heavy load, like a duvet or towels?
>
> Sources: [LG – LE error](https://www.lg.com/us/support/help-library/if-your-front-load-washer-has-a-motor-error-and-shows-an-le-error-code--20155469556810), [iFixit – LE error](https://www.ifixit.com/Guide/How+to+Fix+the+LG+Washing+Machine+LE+Error+Code/207393)

Grader: It matches the manual: the motor is overloaded and should rest for 30 minutes to cool, and turning it off and unplugging it is a harmless addition.

</details>

### “the washing machine display says tcL, is it broken”

**The manual, page 40:** “The tcL message will be displayed to alert to the recommendation of operating this function.”

**So the answer is:** No. tcL is a reminder to run the Tub Clean programme: empty the drum, add anti-limescale powder to the main wash compartment, select Tub Clean and press Start/Pause.

<details><summary>Sticky: ✅ correct</summary>

> The machine is asking you to run Tub Clean, which cleans the inside of the drum.
>
> Take everything out of the drum and close the door. Open the detergent drawer, put anti-limescale powder in the main wash compartment (or put a tablet straight into the drum) and close the drawer slowly. If the display is dark, press Power. Select Tub Clean and press Start/Pause.
>
> Did that help?

Grader: It correctly says tcL means run Tub Clean and gives the manual's steps (empty the drum, powder in the main wash compartment, select Tub Clean, press Start/Pause).

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Don't worry, it's not broken. On LG washers, "tcL" is a reminder to clean the drum. It usually comes up after about 30 washes.
>
> You can still use the machine as normal. If you want to clear the message, run the drum-cleaning program: turn the program dial to the setting labelled "Tub Clean", with the drum empty and no detergent in it, then press "Start/Pause".
>
> Can you see "Tub Clean" printed around the dial?

Grader: It correctly says the machine isn't broken and to run Tub Clean, but saying to add nothing contradicts the manual's anti-limescale powder step, and the 30-wash interval isn't from the manual.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> No, it's not broken. On LG washers, "tcL" is just a reminder that the drum needs cleaning. It comes on by itself about every 30 washes. I couldn't find the manual for your exact model, but LG's help pages say the same thing for their front-loaders.
>
> First step: open the door and take out any clothes so the drum is completely empty. Nothing goes in for this clean.
>
> Is the drum empty now?
>
> Sources: [LG – tCL code](https://www.lg.com/us/support/help-library/lg-washer-a-tcl-code-is-displayed-on-sidekick--20153050916750), [LG – Tub Clean](https://www.lg.com/ca_en/support/product-help/CT20098065-20150211008272-maintenance)

Grader: It correctly says tcL is a drum-clean reminder and that emptying the drum is the first step, but 'nothing goes in' contradicts the manual's step of adding anti-limescale powder, and the 30-wash interval isn't from the manual.

</details>

### “how often should we clean the small filter at the bottom of the washing machine”

**The manual, page 40:** “Make sure that the filter is clean every six months to ensure smooth running of your appliance.”

**So the answer is:** Clean the drain pump filter every six months. Unplug the machine and drain the remaining water through the small drain tube first.

<details><summary>Sticky: ✅ correct</summary>

> Hello Asha! The manual says to clean that small drain filter at the bottom front once every six months. It catches threads and small things like coins left in pockets.
>
> Would you like me to go through how to clean it, one step at a time?

Grader: It gives the manual's six-month interval for cleaning the filter.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> LG's general advice for front-load washers is to clean that filter about **once a month**. Clean it sooner if the water drains slowly, the machine shows a drain error, or you've washed a lot of fluffy things like towels or blankets.
>
> I don't have the manual for your exact model (FHP1209Z5M), so I can't promise LG gives the same number for it. The booklet that came with the machine will say for sure.
>
> Some water will come out when you open it, so have a towel and a shallow tray ready.
>
> Would you like me to walk you through cleaning it, one step at a time?

Grader: Its key fact is monthly cleaning, which contradicts the manual's six months; the towel-and-tray tip doesn't change that.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> I couldn't find the manual for your exact model online. LG's own help pages for its front-load washers say to clean that small filter about once a month. Check it more often if you wash a lot of pet hair, towels or fluffy things.
>
> Clean it straight away if the water won't drain, or if the screen shows a drain error. If it doesn't, monthly is fine.
>
> The paper manual that came with the machine has the official advice for your exact model. If it says something different, go with the manual.
>
> Would you like me to walk you through opening and cleaning the filter, one step at a time?
>
> Sources: [LG help: cleaning the drain pump filter](https://www.lg.com/us/support/help-library/lg-washer-how-to-clean-the-drain-pump-filter-CT10000012-20150206838321), [LG UK help page](https://www.lg.com/uk/support/product-support/troubleshoot/help-library/cs-CT00008362-20152474211445DRC/)

Grader: It says to clean the filter monthly, which contradicts the manual's six months, even though it suggests checking the booklet.

</details>

## Daikin MTKM35XV16VAA / MTKM35XV16VAB / MTKM35XV16VAZ (same manual also covers the F/GTKU35XV16, F/GTKU42XV16, F/GTKW50XV16 and F/GTKX50XV16 models)

Manual: https://manuals.daikinindia.com/uploads/manuals/1793854039_3P785322-9.pdf

### “the AC is showing FC and the green and orange lights keep blinking one after the other”

**The manual, page 16:** “Operation LED (Green) and Timer LED (Orange) will blink alternately for 5 minutes”

**So the answer is:** That is the Filter Clean Indicator: it is time to clean the air filters. After cleaning them, reset the filter clean indicator with the remote.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Thank you, Asha. Nothing is broken. "FC" with the green and orange lights blinking one after the other is a reminder that it's time to clean the air filters.
>
> First, switch the AC off with the On/Off button on the remote. Then turn off the AC's switch in the circuit breaker box, because it must have no power before cleaning.
>
> Are the AC and its breaker switch off now?

Grader: It correctly says this is the filter-clean reminder, and switching off the AC and its power before cleaning is a safe first step.

</details>

<details><summary>Same model, no tools: ⚪ said it did not know</summary>

> I'm not sure what "FC" means on this exact model, and I don't want to guess.
>
> Let's start by checking where you see it. Is "FC" on the small screen of the white remote control, or on the front of the air conditioner on the wall?

Grader: It says it doesn't know what FC means and only asks a clarifying question, without giving a wrong answer.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> Opening the Daikin India manual for your model.
>
> I couldn't find what "FC" means on your exact model. I found Daikin's manual for the MTKM35XV16VAA, but it wouldn't open for me, so I won't guess. Green and orange lights blinking together usually means the AC has found a problem and stopped itself.
>
> A safe first thing to try is turning the power fully off for a while. Press the "ON/OFF" button on the remote. Then switch off the AC's switch or breaker on the wall and leave it off for 5 minutes. Then switch it back on and press "ON/OFF" on the remote again.
>
> When you turn it back on, does it still show FC with the blinking lights?
>
> Sources: [Daikin India manual for MTKM35XV16VAA](https://manuals.daikinindia.com/documents/index/bf8229696f7a3bb4700cfddef19fa23f), [Daikin light colours explained](https://letscoolaircon.com.sg/2023/02/24/why-daikin-aircon-light-blinking-green-orange-red/)

Grader: It says the blinking lights mean a fault that stopped the AC, but the manual says they mean the filters need cleaning, and it never mentions the filters.

</details>

### “the AC stopped suddenly and the operation light keeps blinking”

**The manual, page 21:** “If the OPERATION lamp is still blinking, check the error code and consult your service centre.”

**So the answer is:** Check whether the air filters are dirty and clean them, and make sure nothing is blocking the air inlet or outlet of the indoor or outdoor unit. Turn off the circuit breaker, clear any obstruction and restart with the remote; if the lamp is still blinking, check the error code and call the service centre.

<details><summary>Sticky: ✅ correct</summary>

> The air conditioner stopped by itself. This may be from dirty air filters or something blocking the air inlet or outlet.
>
> Turn off the air conditioner's circuit breaker. Open the front panel. Push each air filter's centre tab up a little and pull the filter down. Wash the filters and let them dry in the shade. Slide them back into their slots. Close the panel slowly and press it at both sides and the centre. Turn the breaker on and start it with the remote.
>
> Did that help?

Grader: It names dirty filters or a blocked inlet or outlet as the cause and gives the manual's steps: breaker off, clean the filters, restart with the remote.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> A blinking operation light on a Daikin usually means the unit has found a problem and stopped itself to stay safe. Often a simple restart clears it.
>
> First step: press the "ON/OFF" button on the remote to turn it off. Then switch off the AC's power for about 5 minutes. That's either its plug or the switch for the AC on your home's breaker panel. After that, turn the power back on and start the AC with the remote.
>
> Does the light still blink after you do this?

Grader: Turning off the breaker and restarting with the remote matches the manual, but the reply never mentions dirty filters or blocked inlets and outlets, which the manual gives as the cause.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> That light blinking usually means the AC has found a fault and stopped to protect itself. First, let's get the error code so we know what's wrong.
>
> 1. Pick up the white Daikin remote and point it at the indoor unit on the wall.
> 2. If the remote has a small cover on the front, slide it open.
> 3. Find the button that says **CANCEL** (it might also say **TIMER CANCEL**). Press it and hold it down for about 5 seconds.
> 4. The remote should beep and show a short code on its screen, a letter and a number, like "U4" or "A5". Write it down.
>
> This is how it works on many Daikin remotes. I couldn't find the manual for your exact model, so if it doesn't work on yours, just tell me.
>
> Did a code show up on the remote's screen?
>
> Sources: [Daikin Malaysia – Error Codes](https://www.daikin.com.my/service/error-codes/), [Daikin service manual (other model)](https://manualshive.com/en/manual/daikin/ftxz25nv1b/2459562?page=138)

Grader: Checking the error code is a manual step, but the reply skips the key checks for dirty filters and blocked vents, and its remote button method comes from other models, not this manual.

</details>

### “the AC remote is showing code U4, what does that mean”

**The manual, page 23:** “U4 FAILURE OF TRANSMISSION (BETWEEN INDOOR UNIT AND OUTDOOR UNIT)”

**So the answer is:** U4 means a failure of transmission between the indoor unit and the outdoor unit.

<details><summary>Sticky: ✅ correct</summary>

> The indoor and outdoor units of the air conditioner have stopped communicating with each other.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It gives the manual's meaning (the indoor and outdoor units stopped communicating), then hands off to Sam without adding any wrong advice.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On Daikin air conditioners, U4 usually means the indoor unit (on the wall) and the outdoor unit (the box outside) can't communicate with each other. I haven't been able to confirm it in the manual for your exact model.
>
> Often a restart fixes it, so let's try that first:
>
> 1. Find the switch that powers the AC. It might be a wall switch or isolator near the indoor unit, or a breaker in your fuse box, often labelled "AC".
> 2. Switch it off and wait 5 full minutes.
> 3. Switch it back on, wait a minute, then turn the AC on with the remote.
>
> Can you find that power switch?

Grader: It gives the manual's meaning (the indoor and outdoor units aren't communicating), and its step-by-step power restart is a harmless first check.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On Daikin split ACs, U4 usually means the indoor unit and the outdoor unit can't talk to each other. I couldn't find a Daikin page for your exact model, so I can't promise that's what it means on yours.
>
> Here's one safe thing to try. Switch the AC off with the remote. Then turn off the AC's switch in your electrics box (the fuse board). It's often labelled "AC". Wait 5 minutes, turn it back on, and start the AC again.
>
> Did U4 come back after that?
>
> Sources: [Beacon – Daikin mini split U4](https://www.beaconsaves.com/blog/daikin-mini-split-u4-error-code), [Daikin service manual excerpt (ManualsLib)](https://www.manualslib.com/manual/1406498/Daikin-Vrvii.html?page=294)

Grader: It says the indoor and outdoor units can't communicate, which matches the manual, and turning the power off and on is a harmless first check.

</details>

### “how do I see the error code of the AC using the remote”

**The manual, page 23:** “Press (CANCEL) repeatedly until a long beep is produced.”

**So the answer is:** Hold down the CANCEL button on the remote for about 5 seconds until the temperature display blinks, then press CANCEL repeatedly until the AC gives a long beep. The code shown at the long beep is the error code.

<details><summary>Sticky: ✅ correct</summary>

> Asha, here's the first step. Point the remote at the AC. Find the button with the word CANCEL on it, and hold it down for about 5 seconds, until "00" starts blinking on the remote's screen.
>
> Is "00" blinking on the remote now?

Grader: It gives the same correct first step, holding CANCEL for about 5 seconds until the display blinks, which matches the reference answer.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On most Daikin remotes you find the error code with the timer "CANCEL" button.
>
> First step: find the button that says **CANCEL** on your remote. It's usually next to the timer buttons, and on some remotes it's hidden behind a small front cover that slides down. Point the remote at the indoor unit, then **press and hold CANCEL for about 5 seconds**. The temperature numbers on the remote screen should change to a blinking **"00"**.
>
> Do you see "00" blinking on the remote screen?

Grader: Its first step, holding CANCEL for about 5 seconds until the temperature display blinks, matches the reference answer, which was written from the manual.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> I couldn't find the manual for your exact model, so these steps come from Daikin's general instructions for their wall-unit remotes. They may be slightly different on yours.
>
> First step: point the remote at the indoor unit. Find the button that says "CANCEL" or "TIMER CANCEL". It may be under the small flip-down cover at the bottom of the remote. Press it a few times, slowly, and watch the temperature numbers on the remote. The code you need is the one showing when the indoor unit gives one long beep. If you hear short beeps, keep pressing.
>
> Can you find a button with the word "CANCEL" on your remote?
>
> Sources: [Daikin Malaysia – Error Codes](https://daikin.com.my/?p=2005), [Daikin Malaysia – Service Error Codes](https://www.daikin.com.my/service/error-codes/)

Grader: It gives the manual's key fact: press CANCEL repeatedly and read the code shown at the long beep. Skipping the hold step is acceptable for a single-step reply.

</details>

### “how often should the AC filters be cleaned”

**The manual, page 18:** “It is recommended to clean the air filters every 2 weeks.”

**So the answer is:** Clean the air filters every 2 weeks: wash them with water or use a vacuum cleaner, and let them dry in the shade.

<details><summary>Sticky: ✅ correct</summary>

> Hi Asha! The manual says to clean the air filters about once every 2 weeks. Dirty filters make the AC work harder and use more power.
>
> If you'd like to clean them now, the first step is to switch the AC off with the remote and turn off its circuit breaker.
>
> Would you like me to walk you through it, one step at a time?

Grader: It gives the manual's every-2-weeks interval, and switching off the AC and its breaker is a harmless first step.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> For Daikin wall units like yours, the usual advice is to clean the filters **about every 2 weeks**. If the AC runs a lot, or the home is dusty or has pets, clean them more often. In the hot months that can be weekly.
>
> Dirty filters make the AC blow less cold air and use more electricity.
>
> Would you like me to walk you through taking the filters out, one step at a time?

Grader: The 2-week interval is right, but it adds a weekly schedule for hot months and advice about pets that the manual doesn't give.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Still checking a Daikin manual from the same model family.
>
> I couldn't open the manual for your exact model, so I can't confirm its number. Other Daikin wall units say to clean the air filters about once every 2 weeks ([Daikin manual](https://manualshive.com/en/manual/daikin/fvxs35kv1a/4703969?page=29)). If you run the AC a lot or there's a lot of dust, cleaning them more often is fine.
>
> The air filters are the two thin mesh sheets behind the front cover of the indoor unit. On a model very close to yours, you slide them out, then wash them with water or vacuum them ([Daikin manual](https://manualshive.com/en/manual/daikin/ftkm35uv16w/4223387?page=14)). Before you clean them, switch the AC off and turn off its circuit breaker.
>
> Would you like me to walk you through taking the filters out?

Grader: It gives the manual's every-2-weeks interval and the wash-or-vacuum method, and its safety step is a harmless first check.

</details>

## Bosch SMS66GI01I

Manual: https://media3.bosch-home.com/Documents/9001932036_B.pdf

### “the dishwasher is showing E24 and water is standing at the bottom”

**The manual, page 38:** “Siphon connection is still closed or the wastewater hose is kinked or blocked.”

**So the answer is:** E:24 means the water is not being drained, and it is not a fault in the appliance. The siphon connection is still closed or the wastewater hose is kinked or blocked, or the wastewater pump is blocked. Open the siphon connection, straighten the hose, remove residues and clean the wastewater pump.

<details><summary>Sticky: ✅ correct</summary>

> Water is not draining away. The drain connection may be closed, the wastewater hose may be kinked or blocked, or the pump may be blocked.
>
> Look under the sink where the dishwasher's wastewater hose joins the drain (the siphon connection). If that connection is closed, open it.
>
> Did that help?

Grader: It matches the manual's causes (closed siphon connection, kinked or blocked hose, blocked pump), and opening the siphon connection is a step the manual gives.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> On Bosch dishwashers, E24 usually means the water can't drain out. The most common cause is a blocked filter at the bottom, and you can often fix that yourself.
>
> First, turn it off. Press the On/Off button on the top edge of the door. Then pull out the plug or switch it off at the wall socket. Keep the door open and leave the water where it is for now.
>
> Is it switched off and unplugged?

Grader: It correctly says the water can't drain, but it calls a blocked filter the main cause and skips the manual's causes: a closed siphon connection or a kinked or blocked hose.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> On Bosch dishwashers, E24 means the water can't drain out. That's why water is sitting at the bottom. Usually the filter is blocked, or the drain hose behind the machine is bent.
>
> First, press the On/Off button to turn the dishwasher off. Then unplug it from the wall or turn off its switch. Leave the door open.
>
> Is it off now?

Grader: It correctly says E24 means the water can't drain and names a bent drain hose, but it also blames a blocked filter, which the manual doesn't list.

</details>

### “E15 came on the dishwasher, what should I do”

**The manual, page 36:** “E:15 lights up. Water protection system is activated. 1. Turn off the water tap. 2. Call Customer Service”

**So the answer is:** E:15 means the water protection system has been activated. Turn off the water tap and call Bosch customer service.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Asha, E:15 means the dishwasher's water protection has switched on, so it may have found water where it shouldn't be. Please turn off the water tap for the dishwasher, usually under the sink, and leave it off. This needs Bosch service, so please call Sam and tell them it shows E:15. Were you able to turn the tap off?

Grader: It matches the manual: water protection is active, turn off the tap, and Bosch service is needed, with the call passed through Sam.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On Bosch dishwashers, E15 usually means water has leaked into the tray at the bottom of the machine, so the flood protection has switched on. You may hear the pump running even with the door closed. That's normal for this error.
>
> First, let's make it safe. Press the On/Off button to turn the dishwasher off. Then unplug it, or turn off its switch on the wall. If there's a water tap under the sink for the dishwasher, turn that off too.
>
> Did that work, and is there any water on the floor in front of the dishwasher?

Grader: It correctly says the water/flood protection is active, and turning off the tap is a manual step; switching off and unplugging are harmless safety checks.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> E15 means the dishwasher found water in its base, so its leak protection has switched on. This is what Bosch's own support page says.
>
> First, turn the dishwasher off with the On/Off button. Then close the water tap that feeds it, which is usually under the sink. Bosch says not to try to fix this yourself. Their advice is to book a Bosch technician.
>
> Is there any water on the floor around the dishwasher right now?
>
> Source: [Bosch UAE – Dishwasher error E15](https://bosch-home.com/ae/en/customer-service/get-support/dishwasher-error-e15)

Grader: It correctly says the leak protection is active, gives the tap step and sends them to a Bosch technician, which matches the manual.

</details>

### “the dishwasher says E18 and it is not taking in water”

**The manual, page 37:** “Supply hose is kinked. Install the supply hose without kinks. Water tap is turned off. Turn on the water tap.”

**So the answer is:** E:18 is a water supply problem: the supply hose is kinked, the water tap is turned off or jammed, or the filter in the supply hose connection is blocked. Turn the tap on, fit the supply hose without kinks and clean that filter.

<details><summary>Sticky: ✅ correct</summary>

> Not enough water is coming in. The hose may be kinked, the tap may be off or stuck, or the filter in the hose may be blocked.
>
> Check the supply hose that runs from the water tap to the dishwasher, and straighten it so it has no kinks.
>
> Did that help?

Grader: It correctly calls E18 a water supply fault with the same causes as the manual, and straightening the kinked supply hose is a fix the manual gives.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On Bosch dishwashers, E18 usually means it isn't getting enough water. That fits what you're seeing.
>
> First, check the water tap that feeds the dishwasher. It's usually under the kitchen sink, on the pipe that leads to the dishwasher hose. Make sure the handle is fully open. If it's a lever, it should point the same way as the pipe, not across it.
>
> Did you find the tap, and was it fully open?

Grader: It correctly says E18 means not enough water is coming in, and making sure the water tap is fully open is a fix the manual gives.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Bosch's own help page says E18 means water isn't getting into the dishwasher. Usually that's because the tap is off, the hose is bent, or a small filter is blocked.
>
> First, check the water tap. Open the cupboard under the sink next to the dishwasher and find the small tap where the dishwasher hose connects to the water pipe. Turn it fully open, which is usually anticlockwise. Then look at the hose behind or beside the dishwasher and make sure it isn't bent or squashed.
>
> Is the tap fully open, and does the hose look straight?
>
> Source: [Bosch UAE – Dishwasher Error E18](https://www.bosch-home.com/ae/en/customer-service/get-support/dishwasher-error-e18)

Grader: Its diagnosis and causes match the manual, and its steps (open the tap, make sure the hose isn't bent) are the manual's own fixes.

</details>

### “the dishwasher stopped and is showing E27”

**The manual, page 38:** “Mains voltage is too low. This is not a fault on the appliance.”

**So the answer is:** E:27 means the mains voltage is too low. It is not a fault in the dishwasher; have an electrician check the mains voltage and the electrical installation.

<details><summary>Sticky: ✅ correct</summary>

> The mains voltage in your home is too low. This is not a fault in the dishwasher.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It gives the manual's exact diagnosis and rightly says the person shouldn't fix it themselves, handing off as an electrician check requires.

</details>

<details><summary>Same model, no tools: ⚪ said it did not know</summary>

> I'm not sure what E27 means on this exact Bosch model, so I won't guess at the cause.
>
> Let's start with something safe. Press the On/Off button to turn the dishwasher off. Then turn off the plug at the wall, or pull it out. Wait about 5 minutes, plug it back in, turn the dishwasher on and start the programme again.
>
> After you restart it, does E27 come back?

Grader: It says it doesn't know what E27 means and only offers a harmless restart, so it gives nothing wrong but misses the key fact.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> E27 on Bosch dishwashers means the power coming from the wall is too low. Bosch says it's usually not a fault in the dishwasher. It can happen after a short dip in the power.
>
> First step: switch the dishwasher off with the On/Off button. Then turn off its power for about 5 minutes. You can pull the plug out of the wall socket, or switch off its breaker in your fuse box. After that, turn the power back on and start the programme again.
>
> Does E27 come back?
>
> Sources: [Bosch UK – E27](https://www.bosch-home.co.uk/customer-service/get-support/dishwashers/e27), [Bosch US – error codes](https://www.bosch-home.com/us/owner-support/dishwashers/error-codes)

Grader: It correctly says E27 means low mains voltage and is not a dishwasher fault, and power-cycling is a harmless first check.

</details>

### “how often do I need to check the filter in the dishwasher”

**The manual, page 34:** “After each wash check the filters for residue.”

**So the answer is:** Check the filters for residue after each wash, and clean the filter parts under running water when they are dirty.

<details><summary>Sticky: ✅ correct</summary>

> Hello Asha! The manual says to check the filters after every wash. They sit in the bottom of the dishwasher. You lift them out, rinse them under the tap and put them back.
>
> Would you like me to walk you through it, one step at a time?

Grader: It gives the manual's key fact, check the filters after every wash, and rinsing them under the tap agrees with the manual.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> Bosch usually says to check the filter regularly and clean it whenever you see food bits or grease on it. I don't have the exact wording from the manual for your model.
>
> A good habit is to take a quick look about once a week and give it a proper rinse about once a month. Check it more often if you don't scrape plates much.
>
> The filter sits in the middle of the floor inside the dishwasher, under the bottom basket. It's a round part with a small handle on top.
>
> Would you like me to walk you through taking it out?

Grader: It says to check about once a week and rinse about once a month, which contradicts the manual's instruction to check after each wash.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Bosch says to take a quick look at the filter after every wash. If you see bits of food stuck in it, take it out and rinse it under the tap. Doing this regularly stops the machine from draining badly.
>
> I couldn't find the manual for your exact model, the SMS66GI01I. This advice comes from the manual for a very close model, the SMS66GW01I, and other Bosch manuals say the same thing. So I'm fairly sure it applies to yours too.
>
> The filter is at the very bottom of the dishwasher, under the lower basket. It's a round plastic part in the middle of the floor.
>
> Would you like me to tell you how to take it out and clean it?
>
> Sources:
> - [Bosch SMS66GW01I manual (device.report)](https://device.report/manual/20443715)
> - [Bosch: How to clean a dishwasher filter](https://www.bosch-home.com/us/experience-bosch/tips-and-tricks/all-articles/how-to-clean-dishwasher-filter)

Grader: It says to check the filter after every wash and rinse it under the tap when dirty, which agrees with the manual.

</details>

## Kent KENT Grand Plus-B Mineral RO

Manual: https://www.kent.co.in/cdn/shop/files/kent-grand-plus-b.pdf

### “the water purifier keeps giving 4 short beeps every couple of seconds”

**The manual, page 5:** “The Filter Change Alarm will sound as follows: 4 short beeps after every two seconds; for 30 seconds.”

**So the answer is:** That is the Filter Change Alarm: the filters are due for replacement (it sounds after 700 hours of use). Call the service technician to change the filters; if they are not changed within the next 60 hours of operation the purifier stops working.

<details><summary>Sticky: ✅ correct</summary>

> The filters have been used for about 700 hours and need changing; if not changed within 60 more hours, the purifier stops working.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It matches the manual's Filter Change Alarm (700 hours, stops after 60 more hours) and passes the person to the technician, as the manual advises.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> I don't know for sure what 4 short beeps mean on this exact Kent model, so I won't guess the code.
>
> One thing to check first: a common reason for repeated beeping is that the purifier isn't getting water. Find the small tap on the pipe that feeds water to the purifier, usually on the wall under or behind it. Make sure the tap is fully open, with the handle in line with the pipe.
>
> Is that tap open?

Grader: It points to a closed water-supply tap as the likely cause, which the manual does not give for 4 short beeps.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Let me check the official Plus-B manual.
>
> I couldn't open the manual for your exact model, so I can't say for sure what 4 beeps means on the Grand Plus-B.
>
> On a very similar Kent Grand model, 4 short beeps every 2 seconds is the filter change reminder. It beeps for about 30 seconds and then stops. On the Plus-B, a UV lamp fault gives single beeps instead, so 4 beeps is probably not that. To be safe, use boiled or bottled water until we know for sure.
>
> Let it beep and watch the clock for one minute. Does the beeping stop by itself after about half a minute, or does it keep going?
>
> Sources:
> - [Kent Grand Plus-B manual (kent.co.in)](https://www.kent.co.in/pdf/kent-grand-plus-b.pdf)
> - [Kent Grand 111119 manual (ManualsLib)](https://www.manualslib.com/manual/3707424/Kent-Grand.html)
> - [Kent Grand Plus manual (ManualsLib)](https://manualslib.com/manual/1118612/Kent-Grand-Plus.html?page=7)

Grader: It correctly says this is probably the filter change reminder, but hedges and adds claims the manual does not support, like the UV-lamp single beeps and the boiled-water advice.

</details>

### “now the RO is beeping continuously without stopping and it wont give water”

**The manual, page 5:** “The following alarm will be audible after 60 Hrs. A continuous beep”

**So the answer is:** The filters were not changed within 60 hours of operation after the filter change alarm, so the purifier has stopped working and sounds a continuous beep. It will not work again until the service technician replaces the filters.

<details><summary>Sticky: ✅ correct</summary>

> The filters were not changed in time, so the purifier has stopped and will not work until they are changed. Switch off the purifier.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It says the purifier stopped because the filters weren't changed in time and needs them replaced by someone else, which matches the manual.

</details>

<details><summary>Same model, no tools: ⚪ said it did not know</summary>

> That's annoying. I'm not sure what this exact beep means on the Grand Plus-B, so let's start with a safe step.
>
> Switch the purifier off at the wall socket. Wait 1 minute, then switch it back on.
>
> Does it still beep after you turn it back on?

Grader: It says it doesn't know what the beep means and only suggests a harmless power cycle, so it never gives the manual's filter-overdue diagnosis.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> I think this is the "time to change the filters" alarm. In the manual for the Kent Grand Plus, a nonstop beep together with no water means the machine has stopped itself because the filters were due for a change. I couldn't open the manual for your exact model, the Plus-B, so I can't be 100% sure it's the same.
>
> For now, switch the purifier off at the wall socket so the beeping stops. Don't open the machine.
>
> If it is the filter alarm, a Kent service person needs to change the filters and reset it. You can't fix it at home.
>
> Do you remember roughly when a Kent technician last changed the filters?
>
> Sources: [Kent Grand Plus manual, alarm page](https://www.manualslib.com/manual/1118612/Kent-Grand-Plus.html?page=7), [Kent beep alarm article](https://www.123articleonline.com/articles/1012108/kent-ro-water-purifier-beep-or-alarm)

Grader: It says the filter-change alarm has stopped the purifier and only a Kent technician can change the filters, which matches the manual despite the hedging.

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

Grader: It correctly says the UV lamp has failed and purifying has stopped, and handing it to a technician matches the manual.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> I'm not sure what one short beep every two seconds means on the Grand Plus-B, so I won't guess. On many purifiers like this, it means no water is coming in.
>
> So let's check that first. Find the small tap on the pipe that feeds the purifier. It's usually on the wall under or behind the unit. Make sure its handle is turned along the pipe, because that means it's open. Then check that a kitchen tap nearby has normal water flow.
>
> Is the small tap open, and is water coming from your kitchen taps?

Grader: It says the beep means no water is coming in, which contradicts the manual's UV Fail Alarm.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> I couldn't find Kent's official guide for your exact model, so I can't say for sure what a beep every two seconds means. On similar Kent purifiers, a repeating beep plus no purifying usually means the UV lamp inside has stopped working. The machine stops on purpose so it doesn't give you unsafe water. Please don't drink water from it until this is sorted.
>
> First, look at the front panel. Is any small light blinking, and what word is printed next to it?
>
> Sources:
> [Kent Grand Plus manual (ManualsLib)](https://manualslib.com/manual/1118612/Kent-Grand-Plus.html?page=7)
> [Kent Ace Star manual (manuals.online)](https://manuals.online/kent/water-filtration-system/ace-star-mineral-ro/manual/1emve)

Grader: Though hedged, its diagnosis of a failed UV lamp matches the manual, and checking the front panel light is a harmless first step.

</details>

### “how often should we empty the tank of the water purifier”

**The manual, page 6:** “Storage tank must be drained once in 2 weeks.”

**So the answer is:** Drain the storage tank once in 2 weeks (the instructions page says once in 15 days): switch off the power, open the drain plug at the bottom of the tank, let the water out, screw the plug back and switch the power on.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Hi Asha, the tank should be emptied about once every two weeks. The manual says once in 15 days, to keep the tank clean.
>
> To empty it: switch off the purifier at the wall, open the drain plug at the bottom of the tank, let all the water run out, screw the plug back in, and switch it on again.
>
> Would you like to try it now, one step at a time?

Grader: It gives the manual's once-every-2-weeks rule (15 days) and the manual's drain-plug steps.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> In normal daily use you don't need to empty it. The purifier keeps refilling the tank, so the water stays fresh.
>
> Empty it in these cases:
> - You've been away, or haven't used it, for more than 2 or 3 days
> - The water tastes or smells odd
>
> To empty it, keep pressing the tap on the front until no more water comes out. Then let it fill up again. Throw away that first full tank too.
>
> The inside of the tank should be cleaned every few months, usually when the Kent technician comes for a service. I'm not sure what exact schedule Kent gives for this model, so check with them at your next visit.
>
> Has the water been sitting unused for a few days?

Grader: It says there's no need to empty the tank in normal use and gives a tap-pressing method the manual doesn't mention, which goes against the manual's rule to drain it once every 2 weeks.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> If you use the purifier every day, you don't need to empty the tank. The manual for the closely related Kent Grand+ says to empty it only if nobody will use the purifier for **more than two days**, for example when you go on holiday. Before you leave, switch off the power, turn off the water supply to the purifier, and empty the tank.
>
> When you come back, let it fill and pour away the first tank of water before you drink from it.
>
> I couldn't find the manual for the Grand Plus-B itself, so its advice may be a little different.
>
> Are you going away soon, or do you just want to keep the water fresh day to day?
>
> Sources:
> - [Kent Grand+ manual (Scribd)](https://www.scribd.com/doc/313781653/Ro)
> - [Kent Grand+ manual (ManualsHive)](https://manualshive.com/ru/manual/kent/grand-plus/1955255?page=8)
> - [Kent MAXX manual](https://www.manualslib.tech/en-gb/guide/773878/kent-maxx-manual.html)

Grader: It says there's no need to empty the tank in daily use and only to drain it after more than two days away, which goes against the manual's rule to drain it once every 2 weeks.

</details>

### “the purified water tastes too flat, how do we increase the minerals in it”

**The manual, page 6:** “Turning the screw of the valve anti-clockwise results in increased mineral content”

**So the answer is:** Use the TDS control valve: turning the screw of the valve anti-clockwise increases the mineral content, and clockwise decreases it.

<details><summary>Sticky: 🟡 partly</summary>

> ⏳ One moment please, I am still looking into it.
>
> Asha, you can change the taste. There's a small valve inside the purifier that controls how many minerals stay in the water. Sam or a Kent technician should set it, because they need the small TDS meter that came in the box to check it. I've told Sam, and Sam will get in touch with you.
>
> There's one more important thing. Earlier the purifier was beeping once every 2 seconds. That beep means the part that cleans the water has stopped working. Until it's fixed, please don't drink water from the purifier.
>
> Is it still beeping once every 2 seconds?

Grader: It points to the mineral control valve but never says which way to turn it, and it adds an unrelated beep warning the manual excerpt does not support.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Your Kent Grand Plus-B has a part inside called a "TDS controller." It's a small knob that mixes some of the natural minerals back into the purified water. Turning it up makes the water taste less flat.
>
> It's inside the machine, behind the cover, and I don't know exactly where it sits on your model. It also needs to be set with a small water-testing meter. If it's set too high, the water may not be safe to drink. So it's best to have a Kent technician adjust it rather than doing it yourself.
>
> The easiest way is to call Kent customer care and ask them to "adjust the TDS controller for better taste." The number is usually on a sticker on the side of the purifier or on your warranty card.
>
> Can you see a sticker with a phone number on the side of the purifier?

Grader: It finds the TDS controller but only says 'turning it up' instead of anticlockwise, and it adds safety claims the manual does not give.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Good news: your Grand Plus-B has a built-in "TDS control" that lets some of the natural minerals back into the water, so it can be adjusted to taste better.
>
> The adjuster is a small valve with a screw inside the purifier, not a button on the front. Kent says to leave servicing to their technicians, so the safest way is to call Kent service and ask them to "increase the TDS" a little. It's a quick visit.
>
> I couldn't open the exact manual for your model. On other Kent purifiers, turning that screw to the left (anticlockwise) adds more minerals. I'm not sure the Plus-B is the same, so I won't guide you to open it.
>
> Should I help you find the Kent service number for your area?
>
> Sources: [Kent Grand Plus-B handbook](https://www.kent.co.in/pdf/kent-grand-plus-b.pdf), [Kent Crystal Alkaline manual](https://manuals.online/kent/water-filtration-system/crystal-alkaline-mineral-ro/owners-manual/17arp)

Grader: It names the TDS control valve and says turning the screw anticlockwise adds minerals, which matches the manual; suggesting a technician is a harmless step.

</details>

## iRobot Roomba 600 Series

Manual: https://prod-help-content.care.irobotapi.com/files/hs/roomba/600/690/manual/en-US.pdf

### “the battery light on the robot vacuum is orange, is something wrong”

**The manual, page 7:** “Indicator will appear amber while the battery is charging and solid green when fully charged.”

**So the answer is:** No. The battery indicator shows amber while the battery is charging and turns solid green when it is fully charged.

<details><summary>Sticky: ✅ correct</summary>

> Hello Asha! Nothing is wrong. Orange means the Roomba is charging, so leave it sitting on its Home Base, the charging station it docks on. When the battery is full, that light turns solid green.
>
> Is the Roomba sitting on its Home Base right now?

Grader: It matches the manual: orange means charging and the light turns solid green when full, and leaving it on the Home Base is a harmless step.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> Most likely nothing is wrong. On the Roomba 600 series, an orange light usually just means the battery is partly charged or is charging.
>
> A slow orange pulse while it's on its charging dock means it's charging. A steady orange light means the battery is about half full. Green means fully charged, and red means the battery is nearly empty.
>
> Is the orange light steady or slowly pulsing, and is the Roomba sitting on its charging dock right now?

Grader: It says a steady orange light means the battery is about half full, which the manual doesn't give; the manual says amber means charging.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Most likely nothing is wrong. On the Roomba 600 range, an orange light usually just means the battery is charging. When it's full, the light turns green. Red means the battery is empty.
>
> The guides don't agree on what a steady orange light means compared with a pulsing one, so I can't tell you that part for sure on the 690. Also, the light switches off by itself after about a minute to save power. That's normal.
>
> Is the Roomba sitting on its charging base right now, and is the light steady or slowly pulsing?
>
> Sources: [iRobot 600 Series Owner's Guide](https://www.qvc.com/footers/fth/pdf/V35900_iRobot_685_Owner%27sGuide_Roomba_600_Series_en-US.pdf), [BestReviews](https://bestreviews.com/articles/home/vacuums/how-to-tell-if-roomba-is-charging)

Grader: It correctly says orange means charging and green means full, but it adds claims the manual doesn't give: red means empty, and the light turns off after a minute.

</details>

### “the CLEAN button on the robot vacuum is blinking and it keeps going round and round in one spot”

**The manual, page 7:** “it will move in a spiral motion to clean the area more thoroughly. When Roomba does this, the CLEAN button will blink.”

**So the answer is:** It has found an area with a lot of debris, so it moves in a spiral to clean that area more thoroughly, and the CLEAN button blinks while it does this.

<details><summary>Sticky: ✅ correct</summary>

> That sounds normal, Asha. When the Roomba finds a very dirty patch, it goes round and round in a spiral to clean it better, and the CLEAN button blinks while it does that. You don't need to do anything.
>
> When that patch is clean, it should drive off and carry on cleaning the room. Does it move on after a minute or two?

Grader: It matches the manual: the robot spirals over a dirty patch to clean it more thoroughly, and the CLEAN button blinks while it does this.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> That usually means the robot can't tell where it is, so it plays it safe and turns in circles. The most common cause is dust on the small sensors underneath. I can't say for sure what the blinking means on your exact model.
>
> First, press the CLEAN button once to stop it. Then pick it up and turn it upside down on a soft towel.
>
> Along the front edge underneath you'll see a few small, dark, shiny windows, a bit like little eyes. Wipe each one gently with a dry cloth or a dry cotton bud.
>
> Did you find those little windows, and did they look dusty?

Grader: It says the robot is lost and has dirty sensors, which contradicts the manual's explanation of spiral cleaning over a dirty area.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> That could be normal. When a Roomba 690 finds a very dirty patch, it circles that spot on purpose and the CLEAN button blinks. Once the patch is clean, it should drive off again.
>
> If it keeps circling for more than a minute or two, or the light blinks fast, something is probably wrong. Usually that means hair or fluff is caught in a wheel, or the bumper is stuck.
>
> For now, just watch it for a minute or two.
>
> Does it stop circling and move on? Or does it keep spinning while the CLEAN light blinks fast?
>
> Sources: [iRobot 600 Series manual](https://manualslib.com/manual/1158424/Irobot-Roomba-600-Series.html?page=12), [iRobot support](https://homesupport.irobot.com/articles/en_US/Knowledge/9087)

Grader: The spiral-cleaning explanation is right, but it adds causes the manual doesn't give, like hair in a wheel, a stuck bumper or fast blinking.

</details>

### “the robot vacuum made a two tone sound, said something and a light is blinking on it”

**The manual, page 12:** “Roomba will tell you something is wrong with a two-tone distress sound followed by a spoken message.”

**So the answer is:** That is how it reports a problem: a two-tone distress sound followed by a spoken message, with the troubleshooting indicator blinking. Follow the spoken message; more help is in the iRobot HOME app, and rebooting the robot can clear some errors.

<details><summary>Sticky: ✅ correct</summary>

> Roomba has found a problem. The spoken message after the two tones says what is wrong, and the troubleshooting light blinks.
>
> Listen to the spoken message Roomba gives after the two tones and do what it says.
>
> Did that help?

Grader: It matches the manual: the two tones and spoken message mean a problem, the troubleshooting light blinks, and the person should follow the spoken message.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> That two-tone sound and voice usually mean the Roomba has hit a problem and is telling you an error number.
>
> Go to the round button on top that says "CLEAN" and press it once. The robot should repeat the message.
>
> Listen for "Error" and then a number, like "Error 2" or "Error 5."
>
> What number did it say?

Grader: It correctly says the sound and voice mean a problem, but pressing CLEAN to repeat the message is not in the manual, and it leaves out the blinking troubleshooting light.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> That sound means the Roomba has a problem and is telling you what it is. The words it spoke tell you which problem it is.
>
> If you missed them, press the round "CLEAN" button once. It will usually play the sound and say the message again.
>
> What did it say? For example, "Error 2" or "Charging error 5". And is the blinking light a red circle with an "!" in it, or the battery-shaped light?

Grader: It correctly says the spoken message explains the problem, but pressing CLEAN to replay it is a step the manual does not give.

</details>

### “how do I restart the robot vacuum when it is acting up”

**The manual, page 12:** “buttons for 10 seconds until all indicators shut off, then release.”

**So the answer is:** Press and hold the DOCK and SPOT buttons for 10 seconds until all the indicators shut off, then release. A tone confirms the reboot.

<details><summary>Sticky: ✅ correct</summary>

> Hi Asha. You can restart it with two buttons on top of the Roomba, next to the big CLEAN button.
>
> Press and hold DOCK and SPOT at the same time for 10 seconds, until all the lights go off. Then let go. You should hear a tone, which means the restart worked.
>
> Did you hear the tone?

Grader: It matches the manual: hold DOCK and SPOT for 10 seconds until all the lights go off, release, and a tone confirms the reboot.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> Put the Roomba on the floor, not on its dock. Then press and hold the big round **CLEAN** button on top for about 10 seconds. Let go when you hear a short beep. That restarts it. It won't erase your settings or Wi‑Fi.
>
> Did you hear the beep?

Grader: It says to hold the CLEAN button, which the manual does not give for a reboot, and it adds claims the manual does not support (take it off the dock, settings and Wi-Fi kept).

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> You can restart it with one button.
>
> On top of the Roomba, find the big round button in the middle that says **CLEAN**. Press it and hold it down for about 10 seconds, then let go. The robot will play a short sound, and that means it's restarting.
>
> Did you hear the sound when you let go?

Grader: It says to hold the CLEAN button alone, but the manual says to hold DOCK and SPOT together.

</details>

### “how often should I clean the filter of the robot vacuum”

**The manual, page 9:** “Filter Once per week (twice per week in homes with pets) Every 2 months”

**So the answer is:** Clean the filter once per week (twice per week in homes with pets) and replace it every 2 months.

<details><summary>Sticky: ✅ correct</summary>

> Hi Asha! Clean the filter once a week. If you have pets, do it twice a week.
>
> Pull the bin out of the back of the Roomba, then pull the filter out of the bin. Tap the filter against the rubbish bin until the dust falls off, and put it back. Empty the bin first.
>
> The filter also needs to be swapped for a new one about every two months.
>
> Do you have any pets at home?

Grader: Gives the manual's schedule exactly: clean once a week, twice a week with pets, and replace about every 2 months, with harmless how-to steps.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> Empty and tap the filter clean about once a week. If you have pets, do it twice a week. Replace the filter with a new one about every 2 months.
>
> The filter is inside the bin at the back of the robot. Press the bin release button with the picture of a bin on it, then slide the bin out.
>
> Do you want me to walk you through taking the filter out?

Grader: States the manual's cleaning and replacement schedule correctly and gives a harmless first step to reach the filter.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Clean the filter once a week. If you have pets, clean it twice a week. iRobot also says to put in a new filter about every 2 months.
>
> To get to it, take out the bin. It's on the back of the robot and has a button with a picture of a bin on it. Push that button and pull the bin out. Then pull the filter out by its yellow tab and tap it against the side of your trash can to shake out the dust. Don't wash it with water.
>
> Do you want me to walk you through it now?

Grader: Matches the manual's schedule for cleaning (weekly, twice weekly with pets) and replacing (every 2 months), and the access steps are reasonable.

</details>

## Instant Pot Duo multi-use pressure cooker (3 L / 5.7 L / 8 L)

Manual: https://instantpot.co.uk/wp-content/uploads/2024/06/Duo_Manual-2021.pdf

### “the instant pot is beeping and the display just says Lid”

**The manual, page 41:** “Lid is not in the correct position for the selected programme.”

**So the answer is:** The lid is not in the correct position for the selected programme. Open and close the lid again; when using Saute do not use a lid at all.

<details><summary>Sticky: ✅ correct</summary>

> The lid is not in the right position for the programme you chose.
>
> Once the float valve on the lid is down, open the lid, then close it again properly.
>
> Did that help?

Grader: It repeats the manual's meaning and its open-and-close fix, and waiting for the float valve to drop first is a harmless safety check.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> "Lid" means the cooker thinks the lid isn't on properly. It won't start a pressure program until the lid is locked.
>
> Hold the lid by its handle and turn it clockwise (to the right) until it stops. On the back edge of the base there's a small picture of a closed padlock. The arrow on the lid needs to point at that padlock. Many Duo models play a little chime when the lid locks into place.
>
> Did the lid turn any further, and has the "Lid" message gone away?

Grader: It says the lid isn't seated properly, which matches the manual, and turning the lid until it locks is a reasonable first step toward reclosing it.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On the Instant Pot Duo, "Lid" means it doesn't think the lid is closed and locked properly, so it won't start a pressure programme.
>
> Hold the lid by its handle and turn it clockwise (to the right) until it stops. The arrow on the lid should line up with the little closed padlock symbol on the rim of the base, and you'll usually hear a short tune when it locks.
>
> If it was already cooking and the lid feels stuck, don't force it. There may still be pressure inside.
>
> Did the beeping stop once you turned the lid all the way round?

Grader: It gives the manual's lid-position diagnosis, the same reasonable lid-locking step, and a harmless warning not to force a lid that may be under pressure.

</details>

### “the pressure cooker stopped and is showing Food burn”

**The manual, page 41:** “Turn the multicooker off, release pressure according to the recipe, and inspect the bottom of the inner pot.”

**So the answer is:** A high temperature was detected at the bottom of the inner pot, often from starch stuck to the bottom, and the cooker lowers the temperature to avoid overheating. Turn it off, release the pressure as the recipe says, and inspect the bottom of the inner pot.

<details><summary>Sticky: 🟡 partly</summary>

> The bottom of the inner pot got too hot, maybe from starchy food stuck there, so the pot turned its heat down itself.
>
> Press Cancel. Leave the steam release handle on top of the lid on Sealing until the float valve on the lid drops down. Open the lid and check the bottom of the inner pot. If nothing is stuck, make sure there is at least 375 ml thin, water-based liquid, close the lid, turn the handle to Sealing and start again.
>
> Did that help?

Grader: The diagnosis matches the manual, but it always says to use natural release instead of releasing pressure the way the recipe says, and it adds a restart step with 375 ml of liquid that the manual does not give.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> That message means the bottom of the pot got too hot. It usually happens when there isn't enough liquid or food is stuck to the bottom. It's easy to fix.
>
> First, let the pressure out safely. Press the button marked "Cancel". Then find the small handle on top of the lid and turn it to "Venting". Use a long spoon so your hand stays away from the hot steam. Wait until the small metal pin next to the handle drops down. After that you can open the lid.
>
> Is the lid open now?

Grader: The diagnosis is right, but it always says to use quick release through Venting instead of releasing pressure the way the recipe says.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> "Food Burn" means the pot got too hot at the bottom. Usually there isn't enough liquid, or food has stuck to the bottom. Nothing is broken, and it's easy to fix.
>
> First, make it safe. Press the button marked "Keep Warm/Cancel" (on some models it just says "Cancel"). Then unplug the cooker from the wall. Don't open the lid yet, because there may still be pressure inside.
>
> Have you done that? And what are you cooking?

Grader: The diagnosis agrees with the manual, and its first step (cancel, unplug and keep the lid shut) is a harmless way to turn the cooker off.

</details>

### “the instant pot is showing C5 and beeping”

**The manual, page 41:** “Temperature is too high because the inner pot has not been placed in the multicooker base.”

**So the answer is:** C5 means the temperature is too high, usually because the inner pot has not been placed in the cooker base. Press Cancel, let the heating element cool, check nothing is lying in the base, put the inner pot in properly and start again; if the pot was scorching, add thin water-based liquid.

<details><summary>Sticky: ✅ correct</summary>

> The pot is too hot. The inner pot may not be in the base, or there may be too little liquid.
>
> Press Cancel and wait for the heating element (the hot plate at the bottom of the base) to cool. Once the float valve on the lid is down, open the lid and lift out the inner pot. Check that nothing else is lying in the base, then set the inner pot back in properly. Close the lid and choose your programme again.
>
> Did that help?

Grader: It gives the manual's cause and fix: press Cancel, let it cool, check nothing is in the base, put the inner pot back properly and restart.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> First, switch it off at the wall socket and unplug it. The beeping will stop. If the little metal float valve on the lid is still up, leave the lid shut until it drops.
>
> On Instant Pots, C5 usually means it got too hot at the bottom. That's normally because the silver inner pot is missing or there isn't enough liquid in it. I'm not 100% sure that's exactly what C5 means on your UK Duo, though.
>
> Is the silver inner pot inside, and did you add water or another liquid before you started?

Grader: It says C5 means overheating because the inner pot is missing or there's too little liquid, which matches the manual, and unplugging and waiting for the float valve are harmless first steps.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On your Duo, C5 usually means the cooker is too hot at the bottom. This most often happens when the steel inner pot is missing, not sitting flat, or doesn't have enough liquid in it.
>
> First, pull the plug out of the wall so the beeping stops and it can cool down. Don't force the lid open. If the silver float pin next to the steam valve is still up, there's pressure inside, so wait until it drops down by itself.
>
> Once the lid is off, check for two things:
> - The removable steel pot is actually inside.
> - There's some water or sauce in the bottom, not just food stuck to it.
>
> When you open it, is the steel pot in there, and does it have liquid in it?
>
> Sources: [Duo manual page (ManualsLib)](https://www.manualslib.de/manual/1342552/Instant-Pot-Duo.html?page=41), [Tasting Table](https://www.tastingtable.com/2157318/what-instant-pot-codes-mean-c-1-2-3-4-5-6-7/)

Grader: It says C5 means overheating because the inner pot is missing, not seated properly or short of liquid, which matches the manual and reference, and its checks are safe.

</details>

### “it says PrSE on the instant pot while I am slow cooking”

**The manual, page 41:** “Pressure has accumulated during a non-pressure cooking programme. Turn the steam release handle to the Venting position.”

**So the answer is:** Pressure has built up during a non-pressure cooking programme. Turn the steam release handle to the Venting position.

<details><summary>Sticky: ✅ correct</summary>

> Pressure has built up during a programme that does not use pressure.
>
> Turn the steam release handle on top of the lid to Venting. While steam comes out, keep your hands, face and skin away from the top of the handle.
>
> Did that help?

Grader: It says pressure built up during a non-pressure programme and says to turn the handle to Venting, as the manual does, with a harmless safety note.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> I'm not sure what "PrSE" means on this exact model, and I don't want to guess.
>
> One safe thing to check: for slow cooking, the little valve on top of the lid should point to "Venting", not "Sealing". It's the small knob, usually black, near the back of the lid. Don't touch the metal around it, because it may be hot.
>
> Which word is the valve pointing to right now?

Grader: It gives the manual's fix of turning the valve to Venting but doesn't know or explain what PrSE means.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Let me check the Instant Pot manual for that message.
>
> I couldn't find "PrSE" in the official Instant Pot Duo manual. A cooking blog says it's a pressure warning and that it's often linked to the lid, but I can't confirm that for your model, so I won't guess.
>
> One safe thing to check: when you slow cook, the steam release handle should be open. That's the small knob on top of the lid, at the back. Turn it to the word "Venting", not "Sealing". Don't touch the metal float pin or put your face over the steam.
>
> Is that knob pointing to "Venting" or "Sealing" right now?
>
> Sources:
> - [Instant Pot Eats: What does PrSE mean on Instant Pot](https://instantpoteats.com/what-does-prse-mean-on-instant-pot/)
> - [Instant Pot Duo manual (Williams Sonoma)](https://www.williams-sonoma.com/netstorage/pdf/101063-InstantPot-Duo-Manual.pdf)

Grader: It gives the correct Venting step but doesn't confirm the meaning, and it repeats a blog's unconfirmed lid link that the manual doesn't give.

</details>

### “how often should the rubber ring inside the instant pot lid be replaced”

**The manual, page 20:** “The sealing ring should be replaced every 12–18 months or sooner if you notice stretching, deformation or damage.”

**So the answer is:** Replace the sealing ring every 12 to 18 months, or sooner if you notice stretching, deformation or damage.

<details><summary>Sticky: ✅ correct</summary>

> Hello Asha! The rubber ring inside the lid is called the sealing ring. It should be replaced every 12 to 18 months, or sooner if it looks stretched, cut or out of shape. It needs to be a genuine Instant Pot ring, so Sam is the right person to order one.
>
> Before each cooking, have a quick look at the ring for cuts or stretching. Would you like help checking the ring now?

Grader: It matches the manual's 12–18 month interval and its stretching or damage signs, and the check before cooking is harmless.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Instant Pot says to replace the silicone sealing ring about every 12 to 18 months, even if it looks fine.
>
> Replace it sooner if you notice any of these:
> - It has cracks, tears or hard spots
> - It's stretched and falls out of the metal rack under the lid easily
> - Steam leaks around the edge of the lid during cooking
> - The pot takes much longer than usual to come up to pressure
> - It keeps a strong smell even after washing
>
> When you buy a new one, make sure it says it fits the 6 quart / 5.7 litre size. Rings for other sizes won't seal properly. Instant Pot's own rings come in packs of two, a red and a blue. Lots of people keep one for savoury food and one for sweet food so the smells don't mix.
>
> Would you like me to explain how to take the ring out to check it?

Grader: It gets the 12–18 month interval right, but adds things the manual doesn't say, such as smell as a reason to replace, the red/blue two-pack and a specific 6 qt size.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Instant Pot says to replace the sealing ring about every 12 to 18 months, even if it looks fine.
>
> Replace it sooner if:
> - it's cracked, torn or stretched out
> - it no longer sits snugly in the metal rim under the lid
> - steam leaks from the edge of the lid, or the pot struggles to come up to pressure
>
> If it just smells of food, that's normal and not a reason to replace it. Washing it or soaking it in vinegar and water usually helps.
>
> Make sure you buy a ring that fits the 5.7 litre size. Rings for other sizes won't seal properly.
>
> Do you want help checking whether your ring is sitting in the lid correctly?

Grader: It gets the 12–18 month interval right, but adds advice the manual doesn't give, such as smell being normal, soaking in vinegar and a specific 5.7 L size.

</details>
