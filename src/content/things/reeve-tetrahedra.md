---
name: The Reeve tetrahedra
kind: idea
dates: "1957"
summary: Four corners, no other lattice points, and any volume you like
people: [john-reeve]
---

A family of tetrahedra, one for each positive integer *r*, with vertices at

> **(0,0,0) · (1,0,0) · (0,1,0) · (1,1,r)**

Every one of them has **exactly four lattice points**, its own corners, with none anywhere else on
the surface or inside. And the volume is **r/6**, which grows without
limit[^reeve-plms-1957][^reeve-tetrahedra-wiki].

That is the whole argument, and it is devastatingly economical. **Pick's theorem** says a lattice
polygon's area is **I + B/2 − 1**, where *I* is the interior lattice-point count and *B* the
boundary count. Area from pure counting, with no measurement. The Reeve tetrahedra show that no
formula of that kind can work in three dimensions, because here the counts never change while the
volume runs away.

[[john-reeve|John Reeve]] published them in *On the volume of lattice polyhedra* in
**1957**[^reeve-plms-1957].

The part that gets left out of the textbooks is that the same paper **supplies a replacement**. By
counting lattice points on *finer* lattices and bringing in the Euler characteristic, Reeve
derived a working three-dimensional volume formula, and extended it in a further note two years
later[^reeve-jlms-1959]. He broke the easy generalisation and then did the harder job.
