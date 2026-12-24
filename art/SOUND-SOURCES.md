# 우리 동 합창단: 이웃 소리 출처와 사용 조건 (3차, 2026-12-23)

사용자 의견 "악기에 치우치지 말고 진짜 그 소리에 가깝게"에 맞춰, 실제 녹음의 파형을 살리고 음 높이와 길이만 맞췄습니다.

파일은 99개입니다. `<이웃>_<옥타브>.mp3`는 보통, `_long`은 길게, `_half`는 두 번에 쓰는 짧은 소리입니다. 음은 모두 파입니다(4 = 349.23Hz, 5 = 698.46Hz, 6 = 1396.91Hz). 코골이와 망치는 녹음에 그 음의 울림을 더했습니다. 세탁기와 청소기는 4차에서 울림 효과를 빼고, 녹음의 빠르기를 바꿔 모터 소리가 파에 오도록 했습니다.

5차(2026-12-23)에서 2명(_5)과 3명(_6) 소리를 고쳤습니다. 원래 높이의 소리는 섞지 않습니다. 할아버지, 망치, 세탁기, 청소기는 소리 전체를 2배, 4배 높였고, 아기, 작가, 성악, 고양이는 음과 함께 목소리 울림도 높였습니다. 1명(_4) 소리와 원본 녹음은 그대로입니다.

6차(2026-12-23)에서 99개 모두 귀에 들리는 크기를 맞췄습니다(ISO 532-1 라우드니스 기준, `make/loud.py`와 `make/level.py`). 게임은 파일마다 음량을 다시 맞추거나 사람 수에 따라 줄이지 말고, 모든 소리를 같은 배율 0.6으로 틀어야 합니다.

모든 녹음은 CC0(저작자가 권리를 포기한 공개 자료)입니다. 상업 이용과 수정이 가능하고 출처 표시 의무가 없습니다. Freesound 녹음은 2026-12-23에 각 페이지의 CC0 표시를 확인하고 그 사이트에서 직접 받았습니다.

| 이웃 | 파일 | 원본 | 만든 사람 |
|---|---|---|---|
| 아기 | baby | [JM_HUMAN_Baby 01c - Crying](https://freesound.org/people/Julien%20Matthey/sounds/167077/) | Julien Matthey |
| 고양이 | cat | [cat meow](https://freesound.org/people/tuberatanka/sounds/110011/) | tuberatanka |
| 강아지 | dog_4 | [Blaffende hond2](https://freesound.org/people/zeshoog/sounds/59513/) | zeshoog |
| 강아지 | dog_5, dog_6 | [Dog Barking](https://freesound.org/people/Jace/sounds/155312/) | Jace |
| 밤샘 작가 | writer | [Grito-hombre](https://freesound.org/people/esmayorga/sounds/356313/) | esmayorga |
| 할아버지 | grandpa | [Snorking#05](https://freesound.org/people/scarfield/sounds/52001/) | scarfield |
| 세탁기 | washer | [Washing Machine 2](https://freesound.org/people/timgormly/sounds/151269/) | timgormly |
| 청소기 | vacuum | [vacuum](https://freesound.org/people/tpd/sounds/263902/) | tpd |
| 망치 이웃 | hammer | [문 두드리는 소리 261068](https://freesound.org/people/tompallant/sounds/261068/) | tompallant |
| 망치 이웃 | hammer | [문 두드리는 소리 103999](https://freesound.org/people/RutgerMuller/sounds/103999/) | RutgerMuller |
| 성악 연습생 | singer | [XSXB-Band-Samples](https://github.com/sparklecatta-lang/XSXB-Band-Samples)의 사람 목소리 "아" | sparklecatta-lang |
| 피아노 학생 | piano | [VCSL](https://github.com/sgossner/VCSL) Upright Piano, Knight | Versilian Studios, Ivy Audio |
| 트럼펫 이웃 | trumpet | [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) Trumpet sus | Versilian Studios |

## 알아 둘 것

- 1차에서 문제였던 비상업 조건의 모음집은 더 쓰지 않습니다. 공개 전에 원본을 다시 받을 필요가 없습니다.
- Freesound 파일은 로그인 없이 받는 미리듣기용 mp3(약 128kbps)입니다. 더 좋은 음질이 필요하면 로그인해서 원본을 받을 수 있습니다.
- CC0는 올린 사람이 자기 녹음이라고 밝힌 것에 근거합니다. 실제 녹음자인지까지는 확인할 수 없습니다.
- 세탁기와 청소기에 종료 멜로디나 알림음은 없습니다. 게임에 제품 이름을 쓰지 않습니다.
- VSCO 2 CE는 의무는 아니지만 출처를 적어 달라고 부탁합니다. 크레딧에 "Versilian Studios, Ivy Audio"를 넣는 것이 좋습니다.
- `v1-잡음있는버전`, `v2-전자음버전`, `v3-세탁기청소기-이전`, `v4-옥타브수정전`, `v5-크기맞추기전`은 비교용입니다. 게임에 쓰지 않습니다.
- 만드는 방법은 `make/make.py`에 있습니다. 위 녹음을 받고 파일 위쪽의 경로를 고친 뒤 실행합니다.
