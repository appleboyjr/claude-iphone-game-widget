# Claude iPhone game widget

Five games in one widget made with the Claude app: **Chess** (against the computer, with hint and undo), **Blackjack**, **Poker** (Texas Hold'em against one computer player), **Sudoku** (Easy, Medium, Hard) and **Reversi**. Blackjack and Poker use free play chips (1,000 a day). Not real money.

![Menu](screenshots/menu.png)

| Chess | Blackjack | Poker | Sudoku | Reversi |
|---|---|---|---|---|
| ![](screenshots/chess.png) | ![](screenshots/bj.png) | ![](screenshots/pk.png) | ![](screenshots/sudoku-typed.png) | ![](screenshots/reversi-play.png) |

The pictures are test renders of this build at the large size, not photos of a phone.

## You need

- iPhone with iOS 26.4 or later (iPad with iPadOS 26.4 or later also works)
- A Claude Pro, Max or Ultra plan. [Widgets](https://support.claude.com/en/articles/18999074-make-your-own-home-screen-widgets-with-claude-for-ios) are in beta on those plans.
- The newest Claude app. Making the widget uses your own Claude usage.

## Get it

Installing from a link or attached files is not an official, documented feature, and it is untested.

Send this to Claude in the app on your iPhone:

> Make me an iPhone widget from these files. Repo: https://github.com/appleboyjr/claude-iphone-game-widget
> Use widget.js and widget.json from the repo root exactly as they are. Do not rewrite or shorten the code. Run your normal widget checks and publish it as my own private widget. If you cannot open the files, tell me and I will attach them.

If Claude cannot open the link, download [widget.js](https://raw.githubusercontent.com/appleboyjr/claude-iphone-game-widget/main/widget.js) and [widget.json](https://raw.githubusercontent.com/appleboyjr/claude-iphone-game-widget/main/widget.json), attach both to the chat and send the same message. To save them on iPhone, touch and hold each link and choose **Download Linked File** (they go to Downloads in the Files app).

Then add the Claude widget to your Home Screen and choose **Chess Trainer**. All five games are inside it.

## Good to know

- **Not tested:** a second person installing from this repo has never been tried. Claude may ask questions, report a check problem or behave differently for you.
- The daily chips change at midnight **UTC+7**, wherever you are (hard-coded).
- The Lock Screen versions show the chess game only.
- `widget.js` is the minified build. The readable source is `src/widget.js`. The build scripts and tests are not included.

---

## ภาษาไทย

วิดเจ็ต iPhone ที่ทำด้วยแอป Claude มี 5 เกม: **หมากรุกสากล** (เล่นกับคอมพิวเตอร์ มีคำใบ้และย้อนตา), **Blackjack**, **Poker** (Texas Hold'em กับคอมพิวเตอร์ 1 คน), **Sudoku** (3 ระดับ) และ **Reversi** ตัวหนังสือในเกมเป็นภาษาอังกฤษ ชิปใน Blackjack และ Poker เป็นชิปฟรีวันละ 1,000 ไว้เล่นเท่านั้น ไม่ใช่เงินจริง

**ต้องมี:** iPhone ที่เป็น iOS 26.4 ขึ้นไป (iPad ที่เป็น iPadOS 26.4 ขึ้นไปก็ได้) แอป Claude เวอร์ชันล่าสุด และแพ็กเกจ Claude Pro, Max หรือ Ultra ([วิดเจ็ต](https://support.claude.com/en/articles/18999074-make-your-own-home-screen-widgets-with-claude-for-ios)ยังเป็นรุ่นเบต้าบนแพ็กเกจเหล่านี้) การสร้างวิดเจ็ตใช้โควตา Claude ของคุณเอง

**วิธีติดตั้ง:** การติดตั้งจากลิงก์หรือไฟล์แนบไม่ใช่ฟีเจอร์ทางการที่มีในเอกสาร และยังไม่ได้ทดสอบ

ส่งข้อความนี้ให้ Claude ในแอปบน iPhone

> สร้างวิดเจ็ต iPhone ให้ฉันจากไฟล์ใน repo นี้: https://github.com/appleboyjr/claude-iphone-game-widget
> ใช้ widget.js และ widget.json ที่อยู่ชั้นบนสุดของ repo ตามเดิมทุกตัวอักษร ห้ามเขียนใหม่หรือย่อโค้ด ตรวจวิดเจ็ตตามขั้นตอนปกติ แล้วเผยแพร่เป็นวิดเจ็ตส่วนตัวของฉัน ถ้าเปิดไฟล์ไม่ได้ให้บอก ฉันจะแนบไฟล์ให้

ถ้า Claude เปิดลิงก์ไม่ได้ ให้ดาวน์โหลด [widget.js](https://raw.githubusercontent.com/appleboyjr/claude-iphone-game-widget/main/widget.js) และ [widget.json](https://raw.githubusercontent.com/appleboyjr/claude-iphone-game-widget/main/widget.json) แล้วแนบทั้งสองไฟล์พร้อมข้อความเดิม วิธีบันทึกบน iPhone: แตะลิงก์ค้างไว้แล้วเลือก **Download Linked File** (ดาวน์โหลดไฟล์ที่ลิงก์) ไฟล์จะอยู่ในโฟลเดอร์ Downloads ของแอปไฟล์

จากนั้นเพิ่มวิดเจ็ต Claude บนหน้าจอโฮมแล้วเลือก **Chess Trainer** ซึ่งมีครบทั้ง 5 เกมอยู่ข้างใน

**ควรรู้**

- **ยังไม่ได้ทดสอบ:** ยังไม่เคยมีคนอื่นลองติดตั้งจาก repo นี้ Claude อาจถามเพิ่ม แจ้งว่าตรวจไม่ผ่าน หรือทำงานต่างออกไป
- ชิปรายวันเปลี่ยนวันตอนเที่ยงคืนตามเวลา **UTC+7** (ตั้งตายตัวในโค้ด)
- แบบหน้าจอล็อกแสดงเฉพาะหมากรุก
- `widget.js` คือไฟล์ที่ย่อแล้ว โค้ดที่อ่านได้อยู่ที่ `src/widget.js` ไม่ได้รวมสคริปต์ build และชุดทดสอบ

## License

MIT, for this project's own code. Icons in the screenshots are [Phosphor Icons](https://phosphoricons.com) (MIT, Copyright (c) 2023 Phosphor Icons).

The chess piece-square values come from Tomasz Michniewski's [Simplified Evaluation Function](https://www.chessprogramming.org/Simplified_Evaluation_Function) as published on the Chessprogramming wiki (wiki content is CC BY-SA 3.0). They are credited and are not claimed under this MIT license.

**สัญญาอนุญาต:** MIT ครอบคลุมโค้ดของโปรเจกต์นี้เอง ค่าตำแหน่งตัวหมากรุก (piece-square) มาจาก Simplified Evaluation Function ของ Tomasz Michniewski ตามที่เผยแพร่บน Chessprogramming wiki (เนื้อหา wiki เป็น CC BY-SA 3.0) ให้เครดิตไว้ และไม่ได้อ้างสิทธิ์ภายใต้สัญญา MIT นี้
