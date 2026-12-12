# 🛬 Pixel Landing Lab

**One runway. The same starting conditions. Can a tiny neural network figure out a softer landing?**

![Animated gameplay: identical start and wind, before training on the left and after on the right](gameplay.gif)

Pixel Landing Lab is an original side-by-side arcade experiment. Watch the initial and trained policies fly the same seed, scrub to touchdown, or take the controls yourself. A failed attempt ends with a cartoon pixel burst.

## Run locally · ลองเล่น

    npm start

Open **http://127.0.0.1:4173**. It uses Node.js and plain browser JavaScript; no package installation or GPU. In manual mode, hold **Space** or **↑** for lift and release to descend. The seed, replay and training controls are in the demo.

## What actually learned?

A small **6 → 6 → 1** MLP has **49 trainable parameters**. It receives numeric state observations and returns one lift value. It is not given successful landings or human flight demonstrations. We start from **48 randomly initialized policies** and select and mutate policies using results inside the same toy game through generation 40. The trainer ranks the candidates with feedback from 32 training seeds, not from the final test sets.

### Paired evaluation

| Fixed seeds | Initial generation-0 champion | Trained checkpoint |
| --- | ---: | ---: |
| 100 held out during training (7001–7100) | 4 landed, 89 crashed, 7 missed | 100 landed, 0 crashed, 0 missed |
| 1,000 additional seeds after freezing the model (9001–10000) | 32 landed, 902 crashed, 66 missed | 998 landed, 2 crashed, 0 missed |

The initial comparison is the best candidate of the first random generation **on training fitness**, not the average of all random candidates. Seed **7001** illustrates a failed landing and a successful landing under identical starting conditions; the two larger tables are more representative. The two late failures are retained in [stress.json](stress.json). These are simulated cases, not evidence of reliability outside this game.

    npm test
    npm run train
    node stress.mjs

[Results](results.json) · [Toy simulator](sim.mjs) · [CPU training](train.mjs)

## ภาษาไทย

เกมพิกเซลนี้ให้เครื่องบินลองลงจอดเองจากน้ำหนักสุ่ม เป้าหมายคือแตะรันเวย์ในช่วงที่กำหนดด้วยความเร็วแนวดิ่งที่เกมยอมรับ โมเดลเห็นเพียงตัวเลขจากฉากกับผลที่เกมให้ ไม่ได้ดูตัวอย่างการลงจอดสำเร็จ กด **ก่อน vs หลังฝึก** เพื่อเทียบ seed เดียวกัน

ทดสอบชุดที่ไม่ใช้ฝึก 100 ฉาก ลงได้ **4 → 100** ครั้ง แต่พอขยายเป็นอีก 1,000 ฉากยังพลาด **2 ครั้ง** ถ่ายช็อตก่อน–หลังจาก seed 7001 ได้โดยไม่ต้องจัดผลล่วงหน้า

> โครงการนี้เป็นเกมอาร์เคด 2 มิติที่ใช้หน่วยพิกเซล กติกาและภาพเอฟเฟกต์เป็นเรื่องสมมติ ไม่ใช่แบบจำลองอากาศยานจริงหรือซอฟต์แวร์ควบคุมการบิน
