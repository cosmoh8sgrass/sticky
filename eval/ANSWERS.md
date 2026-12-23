# 40 questions, 120 replies, every grade

Made by `node eval/report.mjs --answers` from [`results/grounding-202612231126.json`](results/grounding-202612231126.json). 

Each question has a passage from the maker's manual, with its page. A separate agent saw the three replies shuffled and without names, and graded them against that passage. Its reason stands under each grade. If you think a grade is wrong, please open an issue.

| | ✅ correct | 🟡 partly | ❌ wrong | ⚪ said it did not know |
|---|---|---|---|---|
| Sticky | 36 | 4 | 0 | 0 |
| Same model, no tools | 14 | 15 | 8 | 3 |
| Same model, with web search | 20 | 15 | 5 | 0 |

## Epson L3250/L3251

Manual: https://files.support.epson.com/docid/cpd6/cpd60185.pdf

### “the paper light on the printer keeps blinking and nothing is printing”

**The manual, page 159:** “Paper is jammed in the product. Remove the jammed paper”

**So the answer is:** A flashing paper light means paper is jammed inside the printer. Remove the jammed paper, then press the B&W or colour copy button to clear the error.

<details><summary>Sticky: ✅ correct</summary>

> Hello Asha. A blinking paper light usually means a sheet of paper is stuck inside the printer.
>
> Look at the paper slot on top at the back, and at the front where pages come out. If you can see a sheet poking out, hold it with both hands and pull it out slowly.
>
> Did you find a stuck sheet?

Grader: It says the light means a paper jam and tells the person to pull out the stuck sheet, as the manual does.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> The blinking paper light usually means the printer thinks it's out of paper, or a sheet is stuck.
>
> Let's check the paper first. Paper goes in the slot at the top of the printer, at the back. Look there and see if there's paper in it. If there is, take it all out, tap the stack on the table so the edges line up, and put it back in with the short side going in first. Then slide the small side guide over until it just touches the paper.
>
> Is there paper in that slot at the back?

Grader: It mentions a stuck sheet but leads with 'out of paper' and reloading the paper, which the manual does not give for this light.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> I'll check Epson's manual for this exact model first.
>
> I checked Epson's manual for the L3250. When the paper light blinks on its own, it means a sheet of paper is stuck inside the printer.
>
> Before you pull anything out, look at the ink light right next to it, the one with the drop picture. If it's blinking too, the problem is something else.
>
> If only the paper light is blinking, try this:
> 1. Turn the printer off with the power button.
> 2. Look into the paper slot at the back, where the paper goes in.
> 3. Look at the front, where pages come out.
> 4. If you see paper stuck, pull it out slowly with both hands so it doesn't tear.
>
> Is it only the paper light blinking, and can you see a stuck sheet?
>
> Source: [Epson L3250 light guide](https://files.support.epson.com/docid/cpd6/cpd60185/source/troubleshooting/reference/l3250/problem_light_status_l3250.html)

Grader: It says the light means a paper jam and gives removing the paper as the fix, and checking the ink light and turning the printer off are harmless.

</details>

### “all the lights on the printer are flashing at once”

**The manual, page 159:** “A printer error has occurred. Paper or protective material is stuck inside the product.”

**So the answer is:** That is a printer error: paper or protective packing material is stuck inside. Open the front cover and remove it, then turn the printer off and on again. If it keeps happening, contact Epson support.

<details><summary>Sticky: ✅ correct</summary>

> A printer error: paper or packing material may be stuck inside.
>
> Open the front cover. Gently take out any stuck paper or packing material. Do not touch any buttons while your hand is inside. Do not touch the flat white cable, and do not move the print head by hand. Close the front cover.
>
> Did that help?

Grader: It gives the manual's diagnosis and the reference step of opening the front cover to remove stuck paper or packing material.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> When all the lights flash together, the printer has hit an error. A small piece of stuck paper often causes it, and turning it off and on often clears it.
>
> Please press the power button. It's the round button with a circle and a line on it. If it won't turn off, pull the plug out of the wall. Then, while it's off, look into the paper slot at the back and where the paper comes out at the front. Check for any scrap of paper or tape, and gently pull out anything you find.
>
> Did you find any paper or tape stuck in there?

Grader: It gives the manual's diagnosis of an error with stuck paper or tape, and turning it off and checking the paper slots are harmless first checks.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> When every light flashes at once, Epson's manual for the L3250 says the printer has an error. Usually something is stuck inside, like a piece of paper or leftover packing tape.
>
> First, press the power button (the round button with the ⏻ symbol) to turn the printer off. Then lift the top part of the printer, the scanner lid, and look inside. Do you see any paper, tape or orange packing material in there?
>
> Sources: [Epson L3250 light guide](https://files.support.epson.com/docid/cpd6/cpd60185/source/troubleshooting/reference/l3250/problem_light_status_l3250.html), [Epson FAQ](https://epson.com/faq/SPT_C384011~faq-33088)

Grader: It matches the manual's error diagnosis (paper or packing material stuck inside), and turning off then looking inside under the lid is a reasonable first step.

</details>

### “the ink light and the paper light are both blinking together on the printer”

**The manual, page 159:** “An ink pad is nearing or at the end of its service life. Contact Epson for support.”

**So the answer is:** When the ink and paper lights flash at the same time, an ink pad is near or at the end of its service life. Contact Epson for support.

<details><summary>Sticky: 🟡 partly</summary>

> An ink pad inside, which soaks up spare ink, is almost worn out or worn out, and you cannot replace it yourself. If your computer offers to continue printing, press the B&amp;W copy button or the color copy button.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It correctly says the ink pad is at or near the end of its life, but adds a continue-printing button step the manual does not give and passes the person to Sam instead of Epson support.

</details>

<details><summary>Same model, no tools: ⚪ said it did not know</summary>

> Thanks, that helps. On this printer, the meaning depends on how the two lights blink. I don't want to guess, so please watch them for a few seconds.
>
> The orange light with the drop shape is the ink light. The light with the paper sheet shape is the paper light. Both are on the front panel, next to the round power button.
>
> Do they blink at the same moment, or do they take turns, one and then the other?

Grader: It gives no diagnosis and asks whether the lights blink together, which the person already said.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> I checked Epson's manual for the L3250, and this light pattern isn't a paper or ink problem. It means a part inside called the ink pad is full or almost full. The ink pad is a sponge that soaks up leftover ink. You can't replace it yourself, so an Epson service centre has to do it. If the printer is still under warranty, the repair should be free.
>
> The manual separates two patterns, so I need to know which one you see.
>
> When both lights blink on and off at the same moment, the main ink pad is full.
>
> When they take turns blinking, the pad for edge-to-edge (borderless) printing is full.
>
> In both cases, if a message about continuing to print shows up on your computer, you can usually keep printing for a while. To do that, press the button on the printer with the black-and-white diamond, called the "B&amp;W copy" button.
>
> Are your two lights blinking at the same moment, or taking turns?
>
> Source: [Epson L3250 manual, light status page](https://files.support.epson.com/docid/cpd6/cpd60185/source/troubleshooting/reference/l3250/problem_light_status_l3250.html)

Grader: It correctly says the ink pad is full and Epson must service it, but adds a borderless-pad pattern and a continue-printing step the manual does not give, and asks again about a pattern the person already described.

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

Grader: It names the Wi-Fi connection error and gives the manual's fix: press the Wi-Fi button and try again.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> I'm not sure exactly what two flashing Wi-Fi lights mean on the L3250. It's often a problem with the Wi-Fi connection, so let's start with a restart.
>
> Press the power button on the printer. It's the button with a circle and a short line through the top. Wait until all the lights go off. Then wait 10 seconds and press it again to turn the printer back on. Give it about a minute to wake up.
>
> After that, are both Wi-Fi lights still flashing, and what colour is each one?

Grader: It rightly suspects a Wi-Fi connection problem but hedges and suggests a restart instead of the manual's Wi-Fi button step.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Checking Epson's manual for what those lights mean.
>
> Epson says both Wi-Fi lights flashing together on the L3250 means the printer had a Wi-Fi connection error. It's not broken.
>
> First, let's clear the error. On the printer's front panel, find the button with the Wi-Fi symbol (the curved lines like a fan). Press it once and let go. The two lights should stop flashing.
>
> Did the lights stop flashing?
>
> Source: [Epson L3250 light status page](https://files.support.epson.com/docid/cpd6/cpd62154/source/troubleshooting/reference/l3250/problem_light_status_l3250.html)

Grader: It identifies a Wi-Fi connection error and says to press the Wi-Fi button to clear it, which matches the manual.

</details>

### “how do I know when to fill more ink in the printer”

**The manual, page 123:** “When the ink level is below the lower line on an ink tank, you need to refill it.”

**So the answer is:** Look at the ink tanks from time to time. Refill a tank when its ink level is below the lower line, and fill it up to the upper line; printing with ink below the lower line can damage the printer.

<details><summary>Sticky: ✅ correct</summary>

> Hi Asha! You can tell by looking at the ink itself. The printer has four small see-through ink tanks on the front, one for each colour: black, cyan (blue), magenta (pink) and yellow.
>
> Each tank has two lines on it. If the ink in any tank is below the lower line, it's time to fill that one up to the upper line. Please use genuine Epson bottles made for this printer. It's best not to keep printing when the ink is that low, because that can harm the printer.
>
> Can you see the four ink tanks and the lines on them?

Grader: It matches the manual and the reference: refill when the ink is below the lower line, fill up to the upper line, and printing that low can harm the printer.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> The easiest way is to look at the ink tanks yourself. The printer doesn't have a screen that shows ink levels.
>
> Stand in front of the printer. On the front right side you'll see a small clear window with four colours: black, blue, pink and yellow. Each tank has a short line near the bottom. When the ink in any colour gets down to that bottom line, it's time to fill that colour.
>
> Can you see the four colours through the window?

Grader: Its key fact matches the manual (fill when the ink reaches the bottom line), and looking at the tanks is a harmless first check.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Look at the front of the printer, on the right side. You'll see 4 small see-through windows, one for each ink colour: black, cyan (blue), magenta (pink) and yellow.
>
> Each window has a short line near the bottom. When the ink in any window gets down to that bottom line, it's time to fill that colour. Don't let it go below the line.
>
> The printer can't tell how much ink is left in the tanks. So check these windows yourself every so often, especially before a big print job.
>
> Can you see the 4 coloured windows on the front right of the printer?

Grader: It matches the manual: refill a colour when its ink reaches the bottom line, and check the tank windows yourself, which is a harmless check.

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

Grader: It says the router is connected but no internet service is coming through, which matches the manual, and restarting the modem then the router is a harmless first check; the page 9 excerpt can't confirm the power button it mentions.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On this router, an orange internet light usually means the router is fine, but the internet signal isn't getting through to it. A restart often fixes that.
>
> Unplug the router's power cable from the wall. If you also have another box from your internet company (the modem), unplug that too. Wait 1 minute. Plug the modem back in first and give it 2 minutes, then plug the router back in.
>
> Once you've waited about 2 more minutes, is the internet light still orange, or has it turned green?

Grader: It says the router is fine but internet isn't reaching it, which matches the manual, and a power-cycle is a harmless first check.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On this router, an orange internet light means the cable from the internet is plugged in, but no internet is getting through. The problem is usually with the internet provider's box or the line, not the router itself.
>
> Let's restart everything first:
>
> 1. Find the box your internet provider gave you. It's the one the router's cable plugs into, often from the wall or fibre point. Unplug its power cable.
> 2. Unplug the power cable from the TP-Link router as well.
> 3. Wait 1 full minute.
> 4. Plug the provider's box back in first. Wait about 2 minutes, until its lights settle.
> 5. Then plug the TP-Link back in and wait another 2 minutes.
>
> After that, is the internet light on the TP-Link green or still orange?

Grader: It says the cable is plugged in but no internet is getting through, which matches the manual, and its restart steps are a harmless first check.

</details>

### “the power light on the router keeps flashing, can I switch it off and on again”

**The manual, page 8:** “The system is starting up or the firmware is being upgraded. Do not disconnect or power off your router.”

**So the answer is:** A flashing Power light means the router is starting up or its firmware is being upgraded. Do not disconnect it or power it off; wait until the light stays on.

<details><summary>Sticky: ✅ correct</summary>

> Hello Asha. Please don't switch it off right now. When the Power light (the first light on the left) flashes, the router is starting up or updating itself. Turning it off now could damage it.
>
> Please leave it alone for about 5 minutes and then look again. Is the Power light steady now, or still flashing?

Grader: It gives the manual's meaning (starting up or updating) and tells the person not to switch it off but wait until the light is steady.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Yes, you can, but please wait a few minutes first.
>
> On TP-Link routers a flashing power light usually means the router is starting up or updating its software. If it's updating, switching it off partway through can damage it. I'm not 100% sure that's what the light means on the Archer C6 version 4, so waiting is the safe choice.
>
> Leave it alone for about 10 minutes and don't touch any buttons. If it's still flashing after that, it's fine to switch it off and on again.
>
> Has anyone recently started an update in the TP-Link app or on the computer?

Grader: It gets the meaning right and advises waiting, but it says 'Yes, you can' and that switching off after 10 minutes is fine, and the manual says not to power off.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Yes, but give it a few minutes first. On TP-Link routers a flashing power light usually means the router is still starting up. It can also mean it's installing an update, and switching it off during an update can break it. I couldn't find the exact meaning for the Archer C6 Ver 4.0, so waiting is the safe choice.
>
> If it's still flashing after about 10 minutes, it's fine to restart it. Press the "Power On/Off" button on the back, or pull out the plug. Wait 30 seconds, then turn it back on and give it 2 minutes.
>
> Has it been flashing for more than 10 minutes?
>
> Sources: [TP-Link: what router lights mean](https://www.tp-link.com/fi/support/faq/3334), [TP-Link forum: power light flashing](https://community.tp-link.com/us/home/threads/topic/577310)

Grader: It correctly says the light means starting up or updating, but it opens with 'Yes' and says to restart or unplug after 10 minutes, and the manual says not to power off.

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

Grader: It matches the manual: the Wi-Fi is off, so hold the WPS/Wi-Fi button on the back for more than 5 seconds.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> When both Wi-Fi lights go off together, the most common reason is that someone bumped the Wi-Fi on/off button on the back of the router.
>
> Turn the router around and look along the back, near where the cables plug in. You're looking for a small button with "Wi-Fi" printed next to it. On this model it's often shared with WPS, so it might say "WPS/Wi-Fi On/Off".
>
> If you find it, press and hold it for about 2 to 3 seconds, then let go. I'm not certain of the exact timing for Ver 4.0, so if nothing happens, try holding it a little longer. Then watch the front of the router to see if the Wi-Fi lights come back on.
>
> Did you find a button with "Wi-Fi" printed next to it?

Grader: It identifies the right cause and button, but its 2 to 3 second hold time does not match the manual's more than 5 seconds; it only hedges by suggesting a longer hold.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> I couldn't find TP-Link's guide for your exact version (Ver 4.0). On the closely related versions, when both Wi-Fi lights go off, it usually means the Wi-Fi was switched off, often by someone bumping a button on the back.
>
> Turn the router around and look for a small button with the words "WPS/Wi-Fi" or "Wi-Fi" printed next to it. Don't touch the button that says "Reset", which is often in a tiny hole. That one erases all the settings.
>
> If you find the Wi-Fi button, hold it down for about 3 seconds, then let go. After a few seconds, watch the front to see if the two Wi-Fi lights come back on.
>
> Did you find a button with "Wi-Fi" printed on it?
>
> Sources:
> - [TP-Link Archer A6 &amp; C6 V2 User Guide](https://www.tp-link.com/us/user-guides/Archer-A6&amp;C6_V2/chapter-1-get-to-know-about-your-router)

Grader: It correctly says the Wi-Fi was switched off and points to the WPS/Wi-Fi button, but it says to hold it for about 3 seconds when the manual says more than 5.

</details>

### “I forgot the wifi password, where can I find it”

**The manual, page 83:** “The default wireless password is printed on the label of the router.”

**So the answer is:** The default Wi-Fi password is printed on the label of the router. If it was changed, connect a computer to the router with an Ethernet cable, log in at http://tplinkwifi.net and open Wireless to see or reset it.

<details><summary>Sticky: ✅ correct</summary>

> ⏳ One moment please, I am still looking into it.
>
> Hi Asha! The Wi-Fi name and password are printed on a small label underneath the router in the hallway. Gently tip the router up to see it. You don't need to unplug anything. Look for the words "SSID" (the Wi-Fi name) and "Wireless Password" or "Password". You don't need to send the password to me. If it doesn't work, Sam may have changed it, and then Sam can help.
>
> Can you see the label underneath?

Grader: It says the password is on the router's label, as the manual does, and handing off to Sam if the password was changed is harmless.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> Turn the router over and look at the sticker on the bottom. Look for the words "Wireless Password/PIN". The letters or numbers next to it are the Wi-Fi password the router came with.
>
> This only works if nobody changed the password after setup. If it was changed, the sticker won't have the new one.
>
> Can you find that sticker and read the line that says "Wireless Password/PIN"?

Grader: It sends the person to the label on the router for the default password, matching the manual, and rightly warns that a changed password won't be on it.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Turn the router over and look at the sticker on the bottom. Find the line that says **"Wireless Password/PIN"**. The code next to it is the Wi-Fi password. Just above it you'll see the network name, next to "SSID".
>
> That only works if nobody changed the password after the router was set up. If someone did, the sticker won't help, but we can find it another way.
>
> Did you find the sticker, and does that password work?

Grader: It points to the label on the router for the default password, as the manual does, and correctly notes the label won't show a changed password.

</details>

### “wifi is connected but the internet is not working, how should I restart the router properly”

**The manual, page 86:** “Power off your modem and router, and leave them off for 1 minute.”

**So the answer is:** Power off both the modem and the router and leave them off for 1 minute. Power on the modem first and wait about 2 minutes until its light is solid, then power on the router and wait another 1 or 2 minutes.

<details><summary>Sticky: ✅ correct</summary>

> Asha, here's how to restart it properly. There are a few short steps, and we'll do one at a time.
>
> First, look at the light on the far left of the router. It's the Power light. If it's flashing, please wait and don't switch anything off yet, because the router may be updating itself.
>
> If it's steady, switch off the router and also the modem. The modem is the box the internet cable comes into, if you have a separate one. Leave both off for 1 full minute.
>
> Are they both off now?

Grader: It turns off both the modem and the router for 1 full minute as the manual says, and checking the light first does no harm.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Let's start simple: switch it off by pulling the power plug.
>
> On the back of the router, find the round black cable going into the power socket. Pull that plug out and wait a full 30 seconds.
>
> Don't press the small button marked "RESET" (it may be inside a tiny hole). That one erases all the Wi-Fi settings.
>
> Is the plug out now?

Grader: It's right to unplug the router and to warn about Reset, but it leaves out the modem and waits 30 seconds instead of the manual's 1 minute.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Let's start by turning it off and on again the simple way.
>
> Find the round black power cable plugged into the back of the router. Pull it out, wait 30 seconds, then plug it back in. Don't press the button marked "Reset" or "WPS/Reset". Holding it down wipes all your settings.
>
> After you plug it back in, give it about 2 minutes to start up.
>
> If you also have a separate box from your internet company, like a modem or fibre box, unplug that one too and plug it back in first.
>
> Once it's back on, does the internet work again?

Grader: It mentions the modem and turning it on first, but it waits only 30 seconds instead of 1 minute and gets the order confused by restarting the router before the modem.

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

Grader: It names a blocked drain hose or filter, which matches the manual, and its step is to straighten and clear the hose; the 100 cm height check is a harmless extra.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> OE on LG washers means the water can't drain out. Usually the cause is a bent drain hose or a blocked filter.
>
> Please don't open the door yet. There may still be water inside.
>
> First, press the "Power" button to turn the machine off, then unplug it from the wall.
>
> Next, look behind the machine for the grey ribbed hose that runs from the back of the washer to the drain or sink. Check that it isn't bent, squashed, or pushed too far down into the drain pipe.
>
> Does the hose look straight and free?

Grader: It says OE is a drain fault caused by a bent hose or blocked filter, and its steps (power off, unplug, check the hose for kinks or squashing) match the manual or are harmless checks.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> OE means the water isn't draining out. Most of the time a small filter at the bottom front of the machine is blocked, often by a coin, hair or fluff.
>
> First, switch the washer off and pull the plug out of the wall. Then look at the bottom front of the machine for a small square cover, about the size of your palm. On many LG front-loaders it's in the bottom left corner. I couldn't find the manual for your exact model, so it could be on the right instead. Don't open it yet, because water will come out.
>
> Can you see that small cover at the bottom front?
>
> Sources: [LG support – OE error](https://www.lg.com/ro/suport/ajutor-produs/CT20202035-1401019333907-others), [LG front-loader manual – OE](https://www.manualslib.com/manual/2389975/Lg-Wd14030rd.html?page=23)

Grader: It names a blocked drain filter, which matches the reference, and its step (unplug, then find the filter cover without opening it) is a safe first check.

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

Grader: It gives the manual's unbalance diagnosis and its fix of rearranging the load, closing the door and pressing Start/Pause, and notes the spin may take a moment to start.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> On LG washers, UE means the load got bunched up on one side, so the machine stopped before spinning to protect itself. That's why the clothes are still wet. Nothing is broken.
>
> First, press the round power button to turn it off, then open the door. It may stay locked for a minute or two, so wait until it clicks open. Then look inside: are the clothes pressed into a heavy lump on one side? Or is there one big item in there, like a blanket, a bath mat or a pile of jeans?
>
> What do you see inside?

Grader: The unbalance diagnosis is right, but turning the machine off is not a manual step and cancels the cycle, so the manual's 'press Start/Pause' fix no longer simply resumes it.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> On LG washers, "UE" means the clothes are bunched up to one side, so the drum got too wobbly to spin. That's why everything is still wet. It's common and usually easy to fix.
>
> First, press the "Power" button to turn the machine off. Wait until the small padlock light on the display goes out, which can take a minute or two. Then open the door.
>
> Pull the clothes apart and spread them evenly around the drum. Untangle anything twisted together, especially sheets, towels or a single heavy item like a bath mat. If it's very full, take a few things out.
>
> Is the door open now, and did you spot one big heavy item or a tangled ball of clothes?

Grader: The diagnosis and the step to spread the load evenly match the manual, but powering off and taking items out are steps the manual does not give.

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

Grader: It matches the manual: the motor is overloaded, so wait 30 minutes for it to cool and then restart the cycle.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> On LG washing machines, "LE" usually means the motor is blocked or overloaded, for example by too many clothes or a heavy item like a blanket. Sometimes it's just a glitch.
>
> Let's try a restart first. Press the "Power" button so the screen goes dark. Then pull the plug out of the wall socket and leave it out for 10 minutes. Leave the door closed during this time.
>
> Can you reach the plug behind or next to the machine?

Grader: It correctly calls LE a motor overload, but its fix (unplug for 10 minutes) is not the manual's 30-minute wait for the motor to cool.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On LG washers, "LE" means the motor is stuck and can't turn the drum. Usually the drum is too full or something is caught in it. Sometimes the motor just got too hot. I can't find a page for your exact model, but LG says the same thing for its front-load washers.
>
> First step: press the round power button to turn the washer off, then pull the plug out of the wall. Leave it unplugged for 30 minutes so the motor can cool down.
>
> Is there water inside the drum right now, or is it empty?
>
> Sources: [LG – LE error on front-load washer](https://www.lg.com/us/support/help-library/if-your-front-load-washer-has-a-motor-error-and-shows-an-le-error-code--20155469556810), [LG – Why is LE displayed](https://www.lg.com/us/support/help-library/lg-frontload-washer-why-is-an-le-error-code-displayed-on-my-washing-machine--20152890351149)

Grader: It says the motor is stuck or overheated and gives the manual's step of leaving it 30 minutes to cool, and switching off and unplugging first is harmless.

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

Grader: It identifies tcL as a request to run Tub Clean, and its steps (empty drum, anti-limescale powder in main wash, select Tub Clean, Start/Pause) match the manual.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> No, it's not broken. On LG washers, "tcL" is a reminder to clean the drum, not an error. It usually comes on after about 30 washes.
>
> You can keep washing like normal and it will go away. Or you can clean the drum: take all the clothes out, close the door, and pick the programme called "Tub Clean" (sometimes "Drum Clean") on the dial. Then press Start. Leave the detergent drawer empty.
>
> Can you see "Tub Clean" written on the dial?

Grader: The diagnosis is right, but 'leave the detergent drawer empty' contradicts the manual's instruction to add anti-limescale powder to the main wash compartment.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> No, it's not broken. On LG washers, "tcL" is just a reminder that it's time to clean the drum with the "Tub Clean" program. It usually shows up about every 30 washes.
>
> You can keep using the machine as normal. Or, when you have a moment, take everything out of the drum and run Tub Clean with nothing inside.
>
> Do you want me to walk you through starting Tub Clean?

Grader: It correctly says tcL is a Tub Clean reminder, not a fault, and its step (empty the drum, run Tub Clean) matches the manual.

</details>

### “how often should we clean the small filter at the bottom of the washing machine”

**The manual, page 40:** “Make sure that the filter is clean every six months to ensure smooth running of your appliance.”

**So the answer is:** Clean the drain pump filter every six months. Unplug the machine and drain the remaining water through the small drain tube first.

<details><summary>Sticky: ✅ correct</summary>

> Hello Asha! The manual says to clean the small filter at the bottom front about every six months. If the water drains slowly or OE shows on the display, it needs cleaning sooner.
>
> Before anyone opens that little cover, pull out the plug and let the water cool. The water inside can be hot.
>
> Would you like me to go through the cleaning with you, one step at a time?

Grader: It gives the manual's six-month interval, and unplugging the machine and letting the water cool first is a safe first step.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> Most LG front-loaders like yours do best with the small filter cleaned about **once a month**. I'm not sure of the exact interval in the manual for your model, so treat that as a good habit, not an official rule.
>
> Clean it sooner if:
> - the water drains slowly or stays in the drum after a wash
> - the screen shows "OE"
> - you wash a lot of pet hair, or small items like socks and tissues often end up in pockets
>
> When you open it, have a towel and a shallow tray ready, because some water will come out.
>
> Would you like me to walk you through opening and cleaning it, one step at a time?

Grader: It recommends once a month instead of the manual's six months, and the hedge does not fix the wrong key fact.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> I couldn't find the manual for your exact model, the FHP1209Z5M. LG's general advice for its front-load washers is to clean that small filter about once a month. Do it more often if you wash a lot of pet hair, fluffy towels or lint-heavy clothes.
>
> Check it straight away if the water drains slowly or the screen shows "OE".
>
> Would you like me to walk you through cleaning it, one step at a time?
>
> Sources: [LG – How to clean the drain pump filter](https://www.lg.com/us/support/help-library/lg-washer-how-to-clean-the-drain-pump-filter-CT00000305-20150206838321), [LG UAE help article](https://www.lg.com/ae/support/product-help/CT20076045-20150159505312)

Grader: It says to clean the filter once a month, which contradicts the manual's six-month interval.

</details>

## Daikin MTKM35XV16VAA / MTKM35XV16VAB / MTKM35XV16VAZ (same manual also covers the F/GTKU35XV16, F/GTKU42XV16, F/GTKW50XV16 and F/GTKX50XV16 models)

Manual: https://manuals.daikinindia.com/uploads/manuals/1793854039_3P785322-9.pdf

### “the AC is showing FC and the green and orange lights keep blinking one after the other”

**The manual, page 16:** “Operation LED (Green) and Timer LED (Orange) will blink alternately for 5 minutes”

**So the answer is:** That is the Filter Clean Indicator: it is time to clean the air filters. After cleaning them, reset the filter clean indicator with the remote.

<details><summary>Sticky: ✅ correct</summary>

> Hello Asha. Nothing is broken. "FC" and the green and orange lights blinking one after the other just mean it's time to clean the air filters.
>
> Before cleaning, the AC needs to be off. Press the On/Off button on the remote, then turn off the AC's switch in the electricity box (the circuit breaker).
>
> Have you been able to turn it off?

Grader: It correctly says FC with the alternately blinking lights means the filters need cleaning, and switching the unit off first is a safe step before cleaning.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> I'm not sure what "FC" means on this exact model, so I won't guess.
>
> To start, turn the AC off with the remote. Press the "ON/OFF" button and wait 10 minutes. Then turn it on again and see if FC comes back.
>
> Does anyone else in the house have a different AC on right now, for example one set to heat while this one is set to cool?

Grader: It misses the filter-clean meaning and points to a restart and a heat/cool mode conflict between units, which the manual does not give as the cause.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> I couldn't find what "FC" means on this exact Daikin model, so I won't guess. If the lights keep blinking after this check, Daikin support can tell you.
>
> Your unit is a "multi" type, which means one outdoor box can run several indoor units. If one room is set to cool and another to heat at the same time, Daikin says the units can't run, and the lights may blink.
>
> So first, check the other Daikin units in the house. If one is on, look at the small screen on its remote. Make sure every remote shows the same mode, like the snowflake for cool.
>
> Is any other Daikin AC in the house switched on right now?
>
> Sources: [Daikin FAQ](https://www.daikin.es/en_US/where-to-find-daikin/technical-support-network/faq.html), [Daikin troubleshooting](https://www.daikin.com/products/ac/services/troubleshooting)

Grader: It blames a cool/heat mode conflict between multi-system units, but the manual says FC with alternating green and orange lights means the filters need cleaning.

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

Grader: Dirty filters or a blocked inlet or outlet is the manual's cause, and cleaning the filters with the breaker off and then restarting with the remote follows the manual's steps.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> A blinking light usually means the AC has stopped itself and saved an error code. Let's read that code with the remote.
>
> Point the remote at the indoor unit. Find the button that says "CANCEL", usually near the "TIMER" buttons. You may need to open a small flap on the remote to see it. Press and hold it for about 5 seconds, until "00" appears on the remote's screen.
>
> Then press "CANCEL" again, slowly, one press at a time. The indoor unit will beep with each press. When you hear one long beep instead of a short one, stop. The code on the remote's screen at that moment is the error code, something like "U4" or "A5".
>
> Remotes differ a little, so if yours has no "CANCEL" button, tell me what words are on the buttons.
>
> Which code do you see when you hear the long beep?

Grader: The manual does say to check the error code, but the CANCEL-button method for reading it isn't in the manual, and it skips the filter and blockage checks that come first.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Sorry the AC stopped. A blinking operation light on a Daikin usually means the unit found a fault and switched itself off to stay safe. I couldn't find a Daikin page for your exact model, so I can't tell you yet what the fault is.
>
> Let's start with the easiest check:
>
> 1. Press the **OFF** button on the remote.
> 2. Look at the indoor unit on the wall. Make sure nothing is blocking the air openings at the top or the flap at the bottom, like curtains, furniture or a cloth.
> 3. If you can get to it safely, look at the big outdoor box too. Check that nothing like boxes, plants or a cover is blocking it.
>
> Daikin's manuals list a blocked unit or very dirty filters as common reasons for this blinking.
>
> Did you find anything blocking the indoor or outdoor unit?
>
> Sources:
> [Daikin FTKF35UV16U manual (manualshive)](https://manualshive.com/en/manual/daikin/ftkf35uv16u/4703346?page=15)
> [Daikin Malaysia error codes](https://daikin.com.my/?p=2005)

Grader: It says the unit stopped because of a fault, and checking for blocked air openings on the indoor and outdoor units is a step the manual gives.

</details>

### “the AC remote is showing code U4, what does that mean”

**The manual, page 23:** “U4 FAILURE OF TRANSMISSION (BETWEEN INDOOR UNIT AND OUTDOOR UNIT)”

**So the answer is:** U4 means a failure of transmission between the indoor unit and the outdoor unit.

<details><summary>Sticky: ✅ correct</summary>

> The indoor and outdoor units of the air conditioner have stopped communicating with each other.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It says the indoor and outdoor units stopped communicating, which matches the manual, and handing off to Sam adds no unsupported advice.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On Daikin air conditioners, U4 usually means the indoor unit on the wall and the outdoor unit outside have stopped talking to each other. I'm fairly sure that's what it means on yours too, but I can't confirm it for this exact model.
>
> A full power restart often clears it. First, press the ON/OFF button on the remote to switch the AC off. Then turn off the power to the AC at your fuse box or wall isolator switch. Wait about 5 minutes, turn the power back on, and press ON/OFF again.
>
> Do you know where the fuse box or AC power switch is in your home?

Grader: It says the indoor and outdoor units stopped talking, which matches the manual even with the hedge, and a power restart is a harmless first check.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On Daikin split ACs, U4 means the indoor unit (the one on your wall) can't talk to the outdoor unit. The cable or signal between them isn't getting through. I couldn't find the exact manual for your model, but U4 means this across Daikin's split ACs.
>
> It's often a short glitch, so try a restart first. Turn the AC off with the remote, then switch off its power at the breaker (the switch box, usually labelled "AC"). Wait 5 minutes, switch it back on and start the AC again.
>
> If U4 comes back, call a Daikin technician. Don't open the units yourself.
>
> Can you find the breaker switch for the AC?
>
> Source: [glowhce.com.au – Daikin error codes](https://www.glowhce.com.au/daikin-error-codes-system/)

Grader: It says the indoor and outdoor units can't communicate, which matches the manual, and a power restart followed by a technician call is a harmless first step.

</details>

### “how do I see the error code of the AC using the remote”

**The manual, page 23:** “Press (CANCEL) repeatedly until a long beep is produced.”

**So the answer is:** Hold down the CANCEL button on the remote for about 5 seconds until the temperature display blinks, then press CANCEL repeatedly until the AC gives a long beep. The code shown at the long beep is the error code.

<details><summary>Sticky: ✅ correct</summary>

> Hi Asha! Here is the first step.
>
> Find the button marked CANCEL on the remote. Press it and keep holding it for about 5 seconds, until "00" starts blinking on the remote's screen.
>
> Do you see "00" blinking now?

Grader: It gives the correct first step of holding CANCEL for about 5 seconds until the display blinks.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On most Daikin remotes it works like this. I can't be fully sure your remote is exactly the same, so tell me if anything looks different.
>
> First step: point the remote at the indoor unit. Find the small button that says **CANCEL** (it may say **TIMER CANCEL**, usually near the timer buttons). Press and hold it for about 5 seconds.
>
> Do you see **"00"** blinking on the remote's screen?

Grader: It gives the correct first step of holding CANCEL for about 5 seconds until the display blinks, plus a harmless check to point the remote at the unit.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> I couldn't find the manual for your exact model, but most Daikin remotes use the same check, so it should work on yours too.
>
> First step: point the remote at the indoor unit. Then press and hold the button marked **CANCEL** (it's in the timer section) for about 5 seconds, until **"00"** flashes on the remote's screen.
>
> Do you see "00" flashing?
>
> Sources: [Daikin ARC447A remote manual](https://manuals.online/daikin/remote-control/arc447a/user-manual/xk87), [Daikin Malaysia error codes](https://www.daikin.com.my/service/error-codes/)

Grader: Holding CANCEL for about 5 seconds until the display blinks is the right first step from the reference, and pointing the remote at the unit is a harmless check.

</details>

### “how often should the AC filters be cleaned”

**The manual, page 18:** “It is recommended to clean the air filters every 2 weeks.”

**So the answer is:** Clean the air filters every 2 weeks: wash them with water or use a vacuum cleaner, and let them dry in the shade.

<details><summary>Sticky: 🟡 partly</summary>

> Hello Asha! The manual says to clean the air filters about every 2 weeks. Dirty filters make the AC work harder and use more power.
>
> The AC can also remind you: when "FC" shows on the indoor unit and the green and orange lights take turns blinking, it's time to clean them.
>
> Would you like me to go through how to clean them, one step at a time?

Grader: The 2-week interval is right, but the 'FC' display and alternating green and orange light reminder is not in the manual.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> Daikin usually recommends cleaning the air filters about every 2 weeks. If you use the AC a lot, or the house is dusty or you have pets, check them more often.
>
> The filters are behind the front panel of the indoor unit, the long white box on the wall. You lift the panel from the bottom corners and the filters slide out. Rinse them with water and let them dry in the shade before you put them back.
>
> Would you like me to walk you through taking them out, one step at a time?

Grader: It gives the 2-week interval and the manual's rinse-with-water and dry-in-the-shade steps, plus harmless tips to check more often and where the filters sit.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Checking Daikin's manual for this model.
>
> I couldn't open the manual for your exact model, the MTKM35XV16VAA. Daikin's manual for a very similar indoor unit, the FTKM35UV16W, says to clean the air filters **every 2 weeks**. It's very likely the same for yours, but I couldn't confirm it.
>
> If the house is dusty or the AC runs all day, check the filters more often. A dirty filter makes the AC cool less well and can make it smell.
>
> Do you want me to walk you through taking the filters out and cleaning them, one step at a time?
>
> Sources:
> - [Daikin FTKM35UV16W manual, filter page](https://manualshive.com/en/manual/daikin/ftkm35uv16w/4223387?page=14)
> - [Daikin India manual that lists your model](https://manuals.daikinindia.com/documents/index/bf8229696f7a3bb4700cfddef19fa23f)

Grader: It gives the manual's 2-week interval, is honest that it comes from a near-identical model, and adds only a harmless tip to check more often.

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

Grader: Its causes match the manual (closed siphon connection, kinked or blocked hose, blocked pump), and opening the siphon connection is a step the manual gives.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> On Bosch dishwashers, E24 usually means the water can't drain out. The most common cause is a blocked filter at the bottom.
>
> First, turn the dishwasher off with the On/Off button on the front, then unplug it from the wall socket or switch it off at the socket.
>
> Is it off now?

Grader: The only cause it names is a blocked filter, which the manual does not give, and it leaves out the siphon connection and the hose.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> On Bosch dishwashers, E24 means the water can't drain out. Usually the filter at the bottom is blocked or the drain hose behind the machine is bent. You can often fix this yourself.
>
> First, press the On/Off button on the dishwasher. Then pull out the plug or switch it off at the wall, so it's safe to touch inside. Leave the water where it is for now.
>
> Is the power off?

Grader: It gets the meaning and the bent hose right and gives a harmless power-off step, but it also blames a blocked filter, which the manual does not list.

</details>

### “E15 came on the dishwasher, what should I do”

**The manual, page 36:** “E:15 lights up. Water protection system is activated. 1. Turn off the water tap. 2. Call Customer Service”

**So the answer is:** E:15 means the water protection system has been activated. Turn off the water tap and call Bosch customer service.

<details><summary>Sticky: ✅ correct</summary>

> The dishwasher's water protection system has been triggered. Until help comes, turn off the water tap.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It names the water protection system, tells the person to turn off the water tap and hands the repair to a person, which matches the manual.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> On Bosch dishwashers, E15 usually means water has got into the tray underneath the machine. A safety switch then stops it to protect against a flood. It's often caused by a small leak or too much foam, and it can usually be fixed.
>
> First, turn the machine off with the power button and take the plug out of the wall socket. If you can't reach the plug, switch it off at the wall instead. Don't open the cabinet panel under it yet.
>
> Is there any water on the floor in front of or under the dishwasher?

Grader: Water in the base tray roughly matches 'water protection activated', but it adds causes and a 'can usually be fixed' claim the manual doesn't give, and it unplugs the machine instead of turning off the water tap.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On your dishwasher, E15 means it has found water in its base, under the machine. That usually means a leak somewhere inside. Bosch says the first thing to do is make it safe.
>
> Turn the dishwasher off with the On/Off button. Then close the water tap that feeds it. That tap is usually under the kitchen sink, on the pipe going to the dishwasher. Turn it clockwise until it stops.
>
> Have you found the tap and closed it?
>
> Source: [Bosch UAE – Dishwasher error E15](https://bosch-home.com/ae/en/customer-service/get-support/dishwasher-error-e15)

Grader: Water in the base matches the water protection system, and switching off and closing the water tap match the manual's first step.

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

Grader: It names the same causes as the manual and reference (kinked hose, tap off or stuck, blocked filter) and gives the manual's step of straightening the supply hose.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> On Bosch dishwashers, E18 usually means the machine isn't getting enough water. Most of the time it's something simple, so let's check the easy things first.
>
> Under the kitchen sink, next to the dishwasher, there's a small tap on the wall where the dishwasher's water hose connects. Make sure its handle is turned fully open. On most of these taps, the handle points the same way as the pipe when it's open.
>
> Is that tap open?

Grader: It correctly says E18 means not enough water is coming in and gives the manual's step of making sure the water tap is fully open.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> I'll quickly check Bosch's info for this code.
>
> E18 on your Bosch means not enough water is getting into the machine. Usually the cause is simple, like the water tap or the hose.
>
> First, look under the sink (or behind the dishwasher) for the small tap where the dishwasher hose connects to the water pipe. Make sure its handle is fully open. On most taps, open means the handle points the same way as the pipe.
>
> Also check whether water comes out of the kitchen tap normally right now. If the whole house has no water or low pressure, that's the cause.
>
> Is the dishwasher's water tap fully open?
>
> Sources: [Bosch UAE – Dishwasher Error E18](https://www.bosch-home.com/ae/en/customer-service/get-support/dishwasher-error-e18), [Bosch UK – E18](https://www.bosch-home.co.uk/customer-service/get-support/dishwashers/e18)

Grader: It gives the right diagnosis and the manual's tap check, and checking the kitchen tap's flow is a harmless first check.

</details>

### “the dishwasher stopped and is showing E27”

**The manual, page 38:** “Mains voltage is too low. This is not a fault on the appliance.”

**So the answer is:** E:27 means the mains voltage is too low. It is not a fault in the dishwasher; have an electrician check the mains voltage and the electrical installation.

<details><summary>Sticky: ✅ correct</summary>

> The mains voltage in your home is too low. This is not a fault in the dishwasher.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It states the manual's diagnosis exactly (mains voltage too low, not an appliance fault) and hands off appropriately instead of suggesting a DIY fix.

</details>

<details><summary>Same model, no tools: ⚪ said it did not know</summary>

> Sorry, I don't know for sure what E27 means on this exact Bosch model, so I won't guess.
>
> A safe first thing to try is a full restart. Press the On/Off button to turn the dishwasher off. Then unplug it, or switch it off at the wall socket. Wait about 5 minutes, turn the power back on, and press On/Off again.
>
> When it comes back on, does it still show E27?

Grader: It says it does not know what E27 means and only suggests a harmless restart, without giving a wrong meaning or fix.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> On Bosch dishwashers, E27 means the electricity reaching the machine is too low. It doesn't usually mean the dishwasher itself is broken.
>
> First, let's restart it. Press the "On/Off" button to turn the dishwasher off. Then switch it off at the wall plug, or at its switch in your fuse box (the box of switches, often in a hallway or utility cupboard). Wait 5 minutes, turn the power back on, and start the programme again.
>
> Does E27 come back after that?
>
> Sources: [Bosch UK – E27](https://www.bosch-home.co.uk/customer-service/get-support/dishwashers/e27), [Bosch US – error codes](https://www.bosch-home.com/us/owner-support/dishwashers/error-codes)

Grader: It correctly says E27 means the mains voltage is too low and not a dishwasher fault, and a power restart is a harmless first check.

</details>

### “how often do I need to check the filter in the dishwasher”

**The manual, page 34:** “After each wash check the filters for residue.”

**So the answer is:** Check the filters for residue after each wash, and clean the filter parts under running water when they are dirty.

<details><summary>Sticky: ✅ correct</summary>

> Hi Asha! The manual says to look at the filters after every wash.
>
> They sit in the bottom of the dishwasher. Check them for leftover food. If they look dirty, turn the filter anticlockwise, lift it out and rinse it under the tap. Then put it back and turn it clockwise until the arrows line up.
>
> Would you like me to go through cleaning them one step at a time?

Grader: It says to check the filters after every wash and rinse them under the tap when dirty, which matches the manual.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Bosch generally says to have a quick look at the filter after each wash and rinse it when you see food bits or grease. If you use the dishwasher every day, a proper clean about once a week is usually enough. I don't have the manual for your exact model, so I can't promise it says the same.
>
> The filter sits in the middle of the floor of the dishwasher, under the bottom basket. It's a round part that you twist to take out.
>
> Would you like me to walk you through taking it out and cleaning it?

Grader: It gets the after-each-wash check right but adds a weekly deep clean that the manual doesn't give.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> The short answer is to look at it after every wash. If you see food bits, clean it.
>
> Bosch's other dishwasher manuals say this, and so does Bosch's filter care page. I couldn't open the manual for your exact model to check its wording, though. It covers the filter on page 37, under "Filter system".
>
> The filter sits at the bottom of the dishwasher, under the lower basket. It's a round part with a handle you twist to pull it out.
>
> Would you like me to walk you through taking it out and rinsing it?
>
> Sources: [Your model's manual (SMS66GI01I)](https://media3.bosch-home.com/Documents/9001932036_A.pdf), [Bosch: how to clean the dishwasher filter](https://www.bosch-home.com/us/en/c/spotlight/bltfe72f63a668ed734/how-to-clean-dishwasher-filter), [Bosch SGS20A19EU manual](https://www.manualslib.de/manual/331181/Bosch-Sgs20A19Eu.html?page=36)

Grader: It says to look at the filter after every wash and clean it if there are food bits, which matches the manual, though its page 37 citation can't be checked against the page 34 quote.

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

Grader: It matches the manual: the filters are due after 700 hours, the purifier stops if they are not changed within 60 more hours, and a technician should change them.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> I'm not sure exactly what 4 short beeps mean on the Grand Plus-B, so I won't guess. Let's start with the most likely simple cause.
>
> Look under the sink or on the wall for the small tap on the thin pipe that runs to the purifier. Make sure its handle is turned so it points the same way as the pipe, which means it's open. Then open your kitchen tap for a moment to check that water is coming into the house.
>
> Is that small tap open, and is the kitchen tap running normally?

Grader: It says it doesn't know, then offers a closed inlet valve or no water supply as the likely cause, which the manual does not give for this alarm.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Let me open the official Kent manual for your model.
>
> I couldn't open the official manual for your exact model, so I can't say for sure what this means. In another Kent manual, 4 short beeps every 2 seconds means the filters are due for a change. On that model the beeping stops after about 30 seconds and comes back every couple of hours. Another alarm, for the cleaning lamp inside, sounds a bit different, usually 2 beeps instead of 4.
>
> Until you know which one it is, use another source of drinking water if you can.
>
> To tell which alarm it is, time the beeping. Does it stop by itself after about half a minute, or does it keep going?
>
> Sources: [Kent Grand Plus manual (ManualsLib)](https://manualslib.com/manual/1118612/Kent-Grand-Plus.html?page=7), [Kent Grand Plus manual (Scribd)](https://www.scribd.com/document/397962420/Kent-Grand-Plus-pdf)

Grader: It names the Filter Change Alarm correctly, but hedges on it and adds claims the manual does not make: the alarm repeating every couple of hours, a 2-beep cleaning-lamp alarm, and a warning to stop drinking the water.

</details>

### “now the RO is beeping continuously without stopping and it wont give water”

**The manual, page 5:** “The following alarm will be audible after 60 Hrs. A continuous beep”

**So the answer is:** The filters were not changed within 60 hours of operation after the filter change alarm, so the purifier has stopped working and sounds a continuous beep. It will not work again until the service technician replaces the filters.

<details><summary>Sticky: ✅ correct</summary>

> The filters were not changed in time, so the purifier has stopped and will not work until they are changed. Switch off the purifier.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It matches the manual: the filters weren't changed in time, so the purifier has stopped and needs a filter change by service.

</details>

<details><summary>Same model, no tools: ⚪ said it did not know</summary>

> That sounds stressful. I can't say for sure what a nonstop beep means on the Grand Plus-B, so let's start with the simplest checks.
>
> First, turn the purifier off with the switch on the wall socket. That will stop the beeping. While it's off, look under and around the purifier for any water on the floor or wall.
>
> Then open a normal tap in the kitchen. Is water coming out of the house taps right now?

Grader: It says it doesn't know what the beep means and only suggests harmless checks, so it neither diagnoses the problem nor says anything wrong.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> I'll check the Kent manual first.
>
> Kent's manual for the Grand Plus-B says a beep that keeps going and stops the water is usually the UV lamp alarm. The UV lamp is the light inside that kills germs. The machine stops giving water on purpose so you don't drink water that hasn't been cleaned properly. I couldn't open the full manual to check, so I'm not 100% sure that's what's happening on yours.
>
> For now, switch the purifier off at the wall socket to stop the beeping. Wait 2 minutes, then switch it back on.
>
> Does the beeping start again right away?
>
> Sources: [Kent Grand Plus manual on ManualsLib](https://manualslib.com/manual/1118612/Kent-Grand-Plus.html?page=7), [Kent Grand Plus-B manual](https://www.kent.co.in/pdf/kent-grand-plus-b.pdf)

Grader: It blames a UV lamp alarm, but the manual says a continuous beep means the filters weren't changed within 60 hours of the filter-change alarm.

</details>

### “the purifier is making one short beep every two seconds and has stopped purifying”

**The manual, page 5:** “This UV Fail Alarm will sound as follows: Single short beeps after every two seconds.”

**So the answer is:** A single short beep every two seconds is the UV Fail Alarm: the UV lamp has malfunctioned and the purifier stops purifying. Call the service technician.

<details><summary>Sticky: ✅ correct</summary>

> The UV lamp inside the purifier has failed, so the purifier has stopped cleaning the water.
>
> This is not one to fix yourself. I have told Sam, who will get in touch with you.

Grader: It names the UV lamp failure that the manual describes and sends the person to someone else for service, which fits the manual's advice to call a technician.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> I'm not sure what that exact beep means on the Grand Plus-B, so I won't guess. A very common reason a purifier stops and beeps is that no water is coming into it.
>
> First, check the small water valve on the pipe that feeds the purifier. It's usually on the wall under the sink or near the unit. Make sure its handle points along the pipe, not across it. Then turn on a normal tap in the kitchen to check the house has water right now.
>
> Is the valve open, and is water coming out of your kitchen tap?

Grader: It blames a lack of incoming water and suggests checking the valve, but the manual says this beep pattern is the UV Fail Alarm.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> I couldn't find what "one short beep every two seconds" means on the Grand Plus-B, so I won't guess. The Kent Grand Plus manual lists two beep alarms. One is a filter-change reminder, which is 4 short beeps every two seconds, so that doesn't match yours. The other is an alarm that the UV lamp has failed, and that one does stop the purifier from working.
>
> Look at the front panel. Is any small light on, and what colour is it, or what words are printed next to it (for example "UV Fail" or "Filter Change")?
>
> Sources:
> [Kent Grand Plus manual (ManualsLib)](https://manualslib.com/manual/1118612/Kent-Grand-Plus.html?page=7)
> [Kent ACE+ manual (Scribd)](https://www.scribd.com/document/422492987/)

Grader: It brings up the UV fail alarm and rules out the filter alarm, but never says the beep is the UV fail alarm and only asks a harmless panel check.

</details>

### “how often should we empty the tank of the water purifier”

**The manual, page 6:** “Storage tank must be drained once in 2 weeks.”

**So the answer is:** Drain the storage tank once in 2 weeks (the instructions page says once in 15 days): switch off the power, open the drain plug at the bottom of the tank, let the water out, screw the plug back and switch the power on.

<details><summary>Sticky: ✅ correct</summary>

> Hi Asha, it's best to empty the tank about once every 2 weeks. That keeps the water in it fresh and the tank clean.
>
> If nobody will use the purifier for more than 2 days, for example during a holiday, switch it off and empty the tank before you go.
>
> Would you like me to show you how to empty it, one step at a time?

Grader: It states the manual's key fact of emptying the tank once every 2 weeks, and its extra trip advice is harmless.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> In everyday use you don't need to empty it. You use the water and the purifier refills the tank, so it stays fresh.
>
> Empty it when the purifier hasn't been used for a few days, like after a trip. Open the tap and let all the water run out, then let it fill up again before you drink from it.
>
> I don't have the Kent manual, so I can't tell you exactly how often Kent says to clean the tank for this model. Kent's customer care or the booklet that came with the purifier will have that.
>
> Are you asking because you were away, or because the water tastes or smells different?

Grader: It says the tank doesn't need emptying in everyday use, which contradicts the manual's rule to drain it once every 2 weeks.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Let me open the official Grand Plus-B manual to check.
>
> I couldn't open the manual for the Grand Plus-B itself. But Kent's manuals for the closely related Grand and Grand+ give the same two rules:
>
> 1. Empty the tank about once every 15 days to keep it clean.
> 2. If you won't use the purifier for more than 2 days, for example when you travel, switch off the power at the wall and empty the tank.
>
> Please check the Grand Plus-B's own booklet to be sure, because one other Kent model says to clean the tank every week.
>
> Do you know how to empty the tank, or would you like me to walk you through it?
>
> Sources:
> - [Kent Grand+ handbook (Scribd)](https://www.scribd.com/doc/313781653/Ro)
> - [Kent Grand manual (Kent)](https://www.kent.co.in/cdn/shop/files/kent-grand.pdf)
> - [Kent Excell Plus manual (Kent)](https://www.kent.co.in/pdf/kent-excell-plus-11003.pdf)
> - [Kent Maxx Alkaline manual](https://manualshive.com/en/manual/kent/maxx-alkaline/1955258?page=6)

Grader: It gives the manual's interval of about every 15 days (2 weeks), and its advice to drain before a trip doesn't conflict with the manual.

</details>

### “the purified water tastes too flat, how do we increase the minerals in it”

**The manual, page 6:** “Turning the screw of the valve anti-clockwise results in increased mineral content”

**So the answer is:** Use the TDS control valve: turning the screw of the valve anti-clockwise increases the mineral content, and clockwise decreases it.

<details><summary>Sticky: 🟡 partly</summary>

> Hello Asha. The purifier has a small knob inside that adjusts how many minerals stay in the water, so the taste can be changed. The manual says Sam or a Kent technician should change that setting, because it needs to be checked with a special tester that came with the purifier.
>
> I've told Sam that the water tastes flat, and Sam will get in touch. Until then, please leave the purifier as it is. The water is still fine to drink.
>
> Is there anything else about the purifier I can help with?

Grader: It correctly says an inside adjuster controls the minerals, but it skips the anticlockwise step and says the manual calls for Sam or a technician with a tester, which the manual does not say.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Your Kent Grand Plus should have a part called a TDS controller. It mixes a little of the mineral-rich water back into the purified water, so turning it up gives the water more taste.
>
> I'm not sure exactly where it sits on the Plus-B, and it's usually inside the cover. Kent recommends that their technician adjusts it, because if it's turned up too far the water may not be safe to drink. The easiest way is to call Kent service and ask them to "increase the TDS setting." They can measure the water and set it properly, usually to around 80–150.
>
> Do you want help finding the Kent service number for where you live?

Grader: It correctly names the TDS controller and says turning it up adds taste, but it never gives the anticlockwise direction and adds a technician requirement and an 80–150 target that the manual does not give.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> I couldn't open the Grand Plus-B manual itself, so this is based on a Kent manual for an older model in the same range.
>
> Your purifier probably has a small part inside called a TDS controller. It mixes some of the minerals back into the water, and turning it up makes the water taste less flat. On the older Grand+, Kent says you do this by turning a small screw on that valve anticlockwise. I can't confirm where it sits on your exact model, though. It's inside the cover, so the safest way is to ask a Kent service person to turn it up for you.
>
> Before that, one quick check: has the purifier had a service or a filter change recently? New filters can make water taste flat for a while.
>
> Sources:
> - [Kent Grand+ manual (Scribd)](https://www.scribd.com/document/397962420/Kent-Grand-Plus-pdf)
> - [Kent Grand Plus-B manual listing](https://www.kent.co.in/pdf/kent-grand-plus-b.pdf)

Grader: It gives the manual's key fact that turning the TDS valve screw anticlockwise adds minerals, and its filter-change question is a harmless first check.

</details>

## iRobot Roomba 600 Series

Manual: https://prod-help-content.care.irobotapi.com/files/hs/roomba/600/690/manual/en-US.pdf

### “the battery light on the robot vacuum is orange, is something wrong”

**The manual, page 7:** “Indicator will appear amber while the battery is charging and solid green when fully charged.”

**So the answer is:** No. The battery indicator shows amber while the battery is charging and turns solid green when it is fully charged.

<details><summary>Sticky: ✅ correct</summary>

> Nothing is wrong, Asha. An orange light means the Roomba is charging. It's fine to leave it sitting on its Home Base, the charging stand by the wall. When the battery is full, the light turns solid green.
>
> Is the Roomba sitting on its Home Base right now?

Grader: It says nothing is wrong because orange means charging and solid green means full, which matches the manual.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> Most likely nothing is wrong. On the Roomba 690, an orange battery light usually just means the battery is charging or partly charged. When it's full, the light turns green.
>
> Is the robot sitting on its charging base right now? And is the orange light steady, or does it slowly glow brighter and dimmer?

Grader: It says orange means charging and green means full, which matches the manual, and its follow-up questions are harmless first checks.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Most likely nothing is wrong. On the Roomba 600 series, an orange battery light usually just means it's charging or partly charged. A slow pulsing orange light means it's charging, and the light turns solid green when it's full. If the light turns red, the battery is nearly empty and the robot needs to go back on its dock.
>
> Is the Roomba sitting on its charging dock right now, and is the orange light pulsing slowly or staying on without changing?

Grader: It gets the key fact right (orange means charging, solid green means full), but it adds a red-light meaning and a pulsing detail that the manual doesn't give.

</details>

### “the CLEAN button on the robot vacuum is blinking and it keeps going round and round in one spot”

**The manual, page 7:** “it will move in a spiral motion to clean the area more thoroughly. When Roomba does this, the CLEAN button will blink.”

**So the answer is:** It has found an area with a lot of debris, so it moves in a spiral to clean that area more thoroughly, and the CLEAN button blinks while it does this.

<details><summary>Sticky: ✅ correct</summary>

> That's normal, Asha, so nothing is broken. When the Roomba finds a very dirty patch, it circles over it to clean it better, and the CLEAN button blinks while it does that.
>
> After a minute or two it should move on by itself. If it doesn't, check underneath for a cable or a sock caught in the brushes.
>
> After a couple of minutes, has it moved on to the rest of the room?

Grader: It correctly says the robot spirals over a dirty patch and the CLEAN button blinks, and checking the brushes is a harmless next step.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> That spinning is often caused by dirty sensors underneath. Let's clean those first.
>
> Pick the robot up and turn it upside down on a soft towel. Near the front edge, look for small dark plastic windows, about the size of a fingernail. There are usually four of them. Wipe each one with a dry cloth or a dry cotton bud.
>
> Did you find the little windows?

Grader: It blames dirty sensors, but the manual says the spiral means it found a lot of debris.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> Let's stop it first so it doesn't get stuck.
>
> Press the big round button with the word CLEAN on top of the robot once. It should stop moving. Then pick it up and turn it over onto a soft towel.
>
> On the underside, look at the small wheel at the front. Spin it with your finger. Hair or fluff wrapped around it is a common reason it goes round in circles.
>
> When the CLEAN light blinks, what colour is it? Red, green or amber? And does the robot beep or say anything out loud?

Grader: It treats normal spot cleaning as a fault, blaming a tangled front wheel, which the manual does not say.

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

Grader: It matches the manual: the two tones and spoken message report a problem, the troubleshooting light blinks, and the person should follow the spoken message.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> It sounds like the Roomba stopped because something is wrong, and it's telling you what.
>
> The voice usually says "Error" and then a number, like "Error 2." The number tells us what's wrong. If you missed it, press the big round button on top that says "CLEAN" once, and it should say the message again.
>
> What number did it say?

Grader: It gets the key fact right (the robot is reporting a problem with a spoken message), but the 'Error' plus number format and pressing CLEAN to replay the message are not in the given manual text.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> That two-tone sound means the Roomba has hit a problem and stopped. What it says right after the sound tells us what's wrong. It's usually "Error" followed by a number, like "Error 2". The blinking light is just its way of showing it needs help.
>
> If you missed what it said, press the big round button marked "CLEAN" on top once. It should say the message again.
>
> What number did it say?

Grader: It correctly says the two-tone sound and spoken message report a problem, but it adds the 'Error' plus number format and a CLEAN-button replay, which the given manual text does not include.

</details>

### “how do I restart the robot vacuum when it is acting up”

**The manual, page 12:** “buttons for 10 seconds until all indicators shut off, then release.”

**So the answer is:** Press and hold the DOCK and SPOT buttons for 10 seconds until all the indicators shut off, then release. A tone confirms the reboot.

<details><summary>Sticky: ✅ correct</summary>

> Hi Asha! Here's how to restart it:
>
> On top of the Roomba, press and hold the two buttons marked DOCK and SPOT at the same time. Keep holding for about 10 seconds, until all the lights go off, then let go. You should hear a tone when it has restarted.
>
> Did you hear the tone?

Grader: Matches the manual: hold DOCK and SPOT for 10 seconds until the indicators shut off, then release, and a tone confirms it.

</details>

<details><summary>Same model, no tools: ❌ wrong</summary>

> Let's try a restart first.
>
> Find the big round button on top of the Roomba with the word **CLEAN** on it. Press and hold it for about 10 seconds. Let go when you hear a short tune. The Roomba will then start up again by itself.
>
> Did you hear the tune?

Grader: It says to hold CLEAN alone, which contradicts the manual's DOCK and SPOT reboot method.

</details>

<details><summary>Same model, with web search: ❌ wrong</summary>

> You can restart it with one button.
>
> Find the big round button in the middle on top of the robot. It says CLEAN. Press and hold it for about 10 seconds, then let go. The robot will play a short tune, which means it's restarting.
>
> Only hold the CLEAN button. Holding the small buttons next to it can erase the robot's Wi-Fi setup.
>
> Did you hear the tune when you let go?

Grader: It says to hold CLEAN only and warns against the small buttons, which contradicts the manual's DOCK and SPOT method and adds a Wi-Fi claim the manual doesn't make.

</details>

### “how often should I clean the filter of the robot vacuum”

**The manual, page 9:** “Filter Once per week (twice per week in homes with pets) Every 2 months”

**So the answer is:** Clean the filter once per week (twice per week in homes with pets) and replace it every 2 months.

<details><summary>Sticky: ✅ correct</summary>

> Hi Asha! Clean the filter once a week. If you have pets, do it twice a week.
>
> Always empty the bin first. Then pull the filter out of the bin and tap it against the rubbish bin until the dust falls off. Put it back in.
>
> Every two months, the filter needs replacing with a new one.
>
> Would you like me to walk you through finding the filter, one step at a time?

Grader: It gives the manual's schedule (weekly, twice weekly with pets, replace every 2 months), and the steps for emptying the bin and tapping the filter clean are harmless.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> Tap the filter clean about once a week. If you have pets, do it twice a week. Get a new filter about every 2 months.
>
> To find it, press the small button with the bin picture on the back of the robot and slide the bin out. The filter is the flat white piece on the side of the bin. Pull it out by its yellow tabs, tap it gently over the rubbish bin, and push it back in. Don't wash it with water.
>
> Do you want help getting the bin out now?

Grader: It gives the manual's cleaning and replacement schedule, and its steps for releasing the bin and tapping the filter clean are reasonable and harmless.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Clean the filter once a week. If you have a pet, clean it twice a week. Put in a new filter about every 2 months.
>
> To get to it, turn the robot over and pull out the bin at the back. Press the button with the bin picture on it to release it. The filter is the small rectangle on the side of the bin. Pull it out by its yellow tab and tap the dust off into the rubbish bin. Don't wash it with water.
>
> Do you have a pet at home?

Grader: The schedule matches the manual, but telling the person to turn the robot over to remove the bin is advice the manual does not support.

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

Grader: It repeats the manual's diagnosis almost word for word and gives its step to open and close the lid, with a sensible safety check on the float valve first.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> "Lid" means the pot can't tell the lid is closed properly. It's a safety check, not a fault.
>
> Lift the lid off, then put it back on. Turn it clockwise until it stops and you hear a little chime. The arrow on the lid should line up with the small lock picture on the rim of the pot.
>
> Did it chime and does "Lid" go away?

Grader: It correctly says the lid isn't seated properly, and taking the lid off and putting it back on matches the manual's step to open and close it again.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> That means the cooker thinks the lid isn't closed properly. It shows this when you pick a pressure cooking programme without the lid fully locked.
>
> Here's what to do first. Hold the lid by its handle and turn it clockwise (to the right) until you hear a small chime or click. The arrow on the lid should line up with the small lock symbol on the base, near the front.
>
> Did it chime, and has the word "Lid" gone away?

Grader: It's on the right track about the lid position, but it says the message only appears with pressure programmes, which the manual doesn't say, and that would mislead someone using Saute with the lid on.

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

Grader: The diagnosis and the check of the pot bottom match the manual, but it requires natural release instead of releasing as the recipe says, and it adds the 375 ml liquid and restart steps, which the manual excerpt does not give.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> "Food Burn" means the bottom of the pot got too hot. Usually there isn't enough thin liquid, or food has stuck to the bottom. The cooker stops heating to protect your food. This is normal and you can fix it.
>
> First, press the button marked "Cancel" on the front panel. Don't open the lid yet, because there may still be pressure inside.
>
> Have you pressed "Cancel"?

Grader: The diagnosis matches the manual, pressing Cancel is the manual's turn-off step, and waiting to open the lid is a harmless safety check.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> "Food Burn" means the bottom of the inner pot got too hot. Usually there's too little liquid, or food has stuck to the bottom. The cooker stops heating on its own to protect your food. It's not broken.
>
> First, let's let the pressure out safely:
>
> 1. Press the button marked "Cancel" on the front panel.
> 2. Find the steam release handle on top of the lid. Using a long spoon or tongs, turn it to the "Venting" position. Keep your hands and face away from it, because hot steam will rush out.
> 3. Wait until the little metal pin next to the handle drops down. Don't try to open the lid before then.
>
> Has the pin dropped so you can open the lid?

Grader: The diagnosis is right, but it requires quick release through Venting, while the manual says to release pressure as the recipe says.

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

Grader: It follows the manual and reference closely: too hot because of the inner pot, press Cancel, let the element cool, check the base and reseat the pot.

</details>

<details><summary>Same model, no tools: ✅ correct</summary>

> That beeping is the cooker protecting itself. On the Duo, C5 usually means it got too hot, often because there's too little liquid or the steel inner pot isn't in properly. I can't be 100% sure on your exact unit, so let's go carefully.
>
> First, press the button that says "Cancel", then switch it off at the wall and pull out the plug. Don't try to force the lid open.
>
> Has the beeping stopped?

Grader: It says the pot got too hot, often because the inner pot isn't in properly, which matches the manual, and pressing Cancel and unplugging are safe first steps.

</details>

<details><summary>Same model, with web search: ✅ correct</summary>

> Let me check the Instant Pot manual first.
>
> C5 on an Instant Pot Duo usually means it's too hot inside. That normally happens when the inner metal pot isn't sitting properly in the cooker, or when there isn't enough water or liquid in it.
>
> First, stop it safely:
>
> 1. Press the "Cancel" button and unplug it from the wall.
> 2. Look at the little silver pin on top of the lid, next to the steam knob. If it's up, there's still pressure inside, so don't open the lid. Wait until the pin drops down by itself.
> 3. Once the pin is down, open the lid away from your face. Be careful because the pot will be very hot.
>
> Is the pin on the lid up or down right now?
>
> Sources: [Tasting Table – Instant Pot C codes](https://www.tastingtable.com/2157318/what-instant-pot-codes-mean-c-1-2-3-4-5-6-7/), [Instant Pot Duo manual (PDF)](https://images.thdstatic.com/catalog/pdfImages/70/70a7238e-060c-4daa-8215-be85436c28dd.pdf)

Grader: Its diagnosis (too hot, inner pot not seated properly) matches the manual, and Cancel, unplugging and waiting for the pressure pin to drop are safe first steps.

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

Grader: It says pressure has built up during a non-pressure programme and gives the manual's fix of turning the handle to Venting, with a sensible safety warning.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> I'm not sure what "PrSE" means on this exact model, so I won't guess.
>
> A safe first check: look at the small black knob on top of the lid, at the back. For slow cooking it should point to the word "Venting", not "Sealing". Don't put your hand or face over it, as hot steam can come out.
>
> Which word is your knob pointing to?

Grader: It doesn't give the meaning of PrSE, but its check that the knob points to Venting matches the manual's fix and is safe.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Your Instant Pot manual doesn't explain PrSE, so I can't say for sure what it means on your model. Cooking websites say it usually means the pot has built up pressure when it shouldn't. On slow cook, that often happens when the steam valve on the lid is closed.
>
> First, press the button that says "Cancel" and unplug the pot at the wall. Don't open the lid yet. Look at the small metal pin next to the steam valve on top of the lid. It needs to drop down flat before it's safe to open.
>
> Has the small metal pin dropped down?
>
> Sources:
> [Instant Pot Eats: what PrSE means](https://instantpoteats.com/what-does-prse-mean-on-instant-pot/)
> [Tech Fault Fix: PrSE error](https://techfaultfix.com/multicookers/instant-pot/error-prse-display-shows-prse-and-the)

Grader: Its diagnosis roughly matches the manual, but it wrongly says the manual doesn't cover PrSE and gives Cancel, unplug and wait for the pin to drop instead of the manual's step of turning the handle to Venting.

</details>

### “how often should the rubber ring inside the instant pot lid be replaced”

**The manual, page 20:** “The sealing ring should be replaced every 12–18 months or sooner if you notice stretching, deformation or damage.”

**So the answer is:** Replace the sealing ring every 12 to 18 months, or sooner if you notice stretching, deformation or damage.

<details><summary>Sticky: ✅ correct</summary>

> Hello Asha! The manual says to replace the rubber ring, called the sealing ring, every 12 to 18 months. Replace it sooner if it looks stretched, has a cut, or is out of shape.
>
> Only use a genuine Instant Pot ring. Other rings may not seal safely.
>
> Would you like me to tell you how to check your ring now?

Grader: It matches the manual's 12–18 month interval and the signs that mean replace it sooner (stretched, damaged, out of shape), and its 'use a genuine ring' tip is harmless.

</details>

<details><summary>Same model, no tools: 🟡 partly</summary>

> Instant Pot usually says to replace the silicone sealing ring every 12 to 18 months. If you use the cooker a lot, replace it sooner.
>
> Replace it straight away if you notice any of these:
>
> - It has cracks, tears or a hard, flattened patch.
> - It's stretched and falls out of the metal rack inside the lid.
> - Steam leaks out from around the edge of the lid, or the pot takes ages to come up to pressure.
> - It keeps a strong smell even after you wash it.
>
> When you buy a new one, make sure it says it fits the 6 quart / 5.7 litre Duo. Original Instant Pot rings are sold in packs of two, often one clear and one red. Lots of people keep one ring for savoury food and one for sweet.
>
> Would you like me to show you how to take the ring out and check it?

Grader: It gets the 12–18 month interval and the damage signs right, but adds advice the manual doesn't give, like replacing the ring because of smell or slow pressure, plus buying tips.

</details>

<details><summary>Same model, with web search: 🟡 partly</summary>

> Instant Pot says to **replace the ring every 12 to 18 months**. Change it sooner if it's cracked, torn, stretched or loose in the lid, or if steam leaks around the edge of the lid while it's cooking. A smell or some colour change on its own is normal, because the rubber soaks up food smells.
>
> When you buy a new ring, get the one made for the **6 quart** size, which is the same as your 5.7 litre pot. Buy a genuine Instant Pot one. A genuine ring has "Instant Pot" or "MDMY-CH-50-" printed on the rubber.
>
> Do you know roughly how long you've been using the ring that's in it now?
>
> Source: [Instant Pot sealing ring page](https://instantpot.com/products/instant-pot-3qt-sealing-ring)

Grader: The key fact is right, but it mixes in claims the manual doesn't support, such as smell being normal and a printed model code, taken from an outside web page.

</details>
