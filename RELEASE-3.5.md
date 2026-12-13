# Christmas Town v3.5.0 통합 패치 검증 보고서

**현장 리허설 미완료** · 배포 후보 · GitHub Pages 및 운영 Firebase에는 적용하지 않음

기준은 `YEOMT/christmas-town`의 `main` v3.3.0 [a02e068c](https://github.com/YEOMT/christmas-town/commit/a02e068c3f0a8648bdde5d87b4be4b6f67eacd15)입니다. v3.4와 v3.5를 `codex/v3.5.0-world-game-polish`에 통합했습니다. 최종 커밋과 검토 링크는 이 변경을 제출한 PR에서 확인할 수 있습니다.

## 사용자가 체감하는 변화

- 입장할 때 기본 모습으로 바로 들어가거나 여섯 캐릭터를 꾸밀 수 있습니다. 모자를 잠깐 숨기고 머리색을 고르거나 캐릭터를 돌려 보세요. 코디 세 칸은 브라우저 안에 저장됩니다.
- 걸어갈 위치를 한 번 눌러도 되고 왼손으로 이동하면서 오른손으로 마을을 둘러볼 수도 있습니다. 나침반을 누르면 시점이 돌아옵니다. 실내에서는 벽과 의자 뒤로 시점이 넘어가는 것을 줄이기 위해 회전을 제한합니다.
- 예물 뽑기는 십자키로 조준한 뒤 집게를 내립니다. 위에서 본 지도는 정답을 표시하지 않습니다. 대상 그림과 평면도를 눌러도 집게가 움직이지 않습니다. 별빛은 멈춘 위치에서 신기록을 판정하고, 선물탑은 연속 성공으로 회복한 너비를 보여 줍니다.
- 쪽지 12번을 처음 읽으면 이야기 번호는 12번, 개인 진도는 1/12입니다. 친구가 먼저 찾은 쪽지를 내가 찾으면 내 진도만 늘어납니다. 연결 묵상은 관련된 두 본문을 본인이 읽은 뒤에 나옵니다.
- 진행자가 전체 이동이나 경기 종료를 누르면 제출 인원과 미제출 기록에 미치는 영향을 먼저 확인합니다. 채팅을 잠시 멈춘 동안에도 진행자가 보낸 공지를 받을 수 있습니다.

## 요구사항별 구현 및 확인 범위

표의 완료는 구현과 기재한 시험 범위를 뜻합니다. 실제 연령별 사용성, 개별 휴대폰 성능, 현장 네트워크 검증은 아래에 별도로 적었습니다. 파일은 별도 표시가 없으면 `dist/` 아래에 있습니다.

| 시험 항목 | 상태와 확인 내용 | 주요 파일 |
|---|---|---|
| QA-01~05 입장·입력 | 구현 완료. 8방향·부분 이동량·대각선 속도, 카메라 방향 변환, 10초 동시 터치, 핀치, 취소·포커스 상실·화면 회전·포인터 해제·메뉴, 탭 이동. 실제 전화 수신과 앱 전환은 미검증 | scene-input.js, scene-controller.js, orbit.js |
| QA-06~07 카메라 | 구현 완료. 0/90/180/270/360도 및 복귀, 건물 후면과 가림 처리, 예배당 ±30도·카페 ±22도, 착석. 모든 오브젝트의 모든 시점에서 관통 여부를 확인하지는 못함 | cozy-view.js, cozy-kit.js, cozy-plaza.js, cozy-interiors.js |
| QA-08~10 길 찾기·착석 | 구현 완료. 도로·방향·장소·발견 표시, 확대 지도, 장소 이동, 진행자 위치, 가까운 빈자리와 수동 선택, 좌석 경합 | town-map.js, app.js, sanctuary-nav.js, room-core.js |
| QA-11~14 외형 | 구현 완료. 모바일 탭·스크롤, 마지막 머리색·피부색, 안경·눈, 모자 임시 숨김, 코디 저장·취소·복원, 6종 외형, 고양이 5가지 조합 × 4각도, 구형 외형 기본값과 저장 규칙. 모든 조합의 소품 간섭과 원격 동시 렌더링은 표본 확인 | wardrobe.js, character-styles.js, winter-doll.js, avatar.js, wardrobe.css |
| QA-15~18 예물 | 구현 완료. 수동 조작, 짧게·길게 누르기, 물체와 평면도 탭 무반응, 중복 하강 방지, 정식 시드, 자유 배치, 아래 160회 실험 | party-crane.js, party-crane-model.js, party-arcade.css |
| QA-19 별빛 | 구현 완료. 두 번 입력, 최고 1,301.6m 후 643.4m 정지, 출발선 복귀, 1,700m 도착, 정지 후 노출·신기록 및 마감 처리 | star-flight.js, games.js |
| QA-20 선물탑 | 구현 완료. 잘림 후 너비 104, 퍼펙트 3회로 10 회복해 114, 실패 시 550점, 재도전·마감 150점 | party-arcade.js, party-arcade.css |
| QA-21~23 말씀·촛불 | 구현 완료. 다른 두 장 발견 뒤 새 참가자의 12번 첫 발견, 본인/공동 중복 제거와 승인 직후 표시. 촛불 참여 UI·동작·신규 쓰기 제거, 예전 데이터 유지 | verse-progress.js, ribbon-locations.js, app.js, cozy-fallback.js, sanctuary-architecture.js |
| QA-24~26 공식 점수 | 구현 완료. 자유 80점과 공식 10점 분리, 세 종목 마감 시점, 중복·지난 경기 제출 차단, 공식 점수 시상 | round-policy.js, room-core.js, firebase-net.js, games.js, ../server.mjs, ../database.rules.json |
| QA-27~28 진행 | 구현 완료. 미제출 시 경고·취소·확인, 기존 제출 보존, 일시정지 중 일반 메시지 차단과 진행자 공지 수신 | app.js, room-core.js, firebase-net.js |
| QA-29~30 사진·접근성 | 구현 완료. 포즈·HUD 복귀와 PNG, 큰 글씨, 간편 지도 왕복, 모션 감소, 음소거 상태. 실제 기기별 음질과 여러 원격 기기의 동시 포즈는 미검증 | app.js, town-world.css, cozy-view.js, cozy-fallback.js |
| QA-31 반복 사용 | 부분 검증. 구역 전환, 게임 재시작, 사진, 캐릭터 편집, WebGL과 지도 전환을 반복. 행사 시간에 걸친 GPU 메모리·오디오·리스너 누수 계측은 미실시 | scene-controller.js, cozy-view.js, games.js |
| QA-32 배포 경로 | 로컬 검증 완료. 단독 HTML 오프라인 입장과 게임, 정적 하위 경로, 로컬 신호 서버를 통한 브라우저 방. 실제 공개 사이트 전환은 미실시 | ../scripts/build.mjs, index.html, firebase-config.js, town-build.json |

## 기록과 운영 호환성

- 종전 개인 최고 기록, 성탄 여권, 말씀 원문, 리본 위치, 트리 장식, 음악·악기, 캐릭터 선택지를 유지합니다. 오래된 외형은 허용되는 값으로 변환하고 기존 안경도 복원합니다. 코디 저장과 사진은 개인 기기에서 처리합니다.
- 방 통신 규약은 4를 유지합니다. 방·경기·참가자별 첫 유효 공식 기록을 보관합니다. 공식 기록은 개인 최고를 갱신할 수 있습니다. 개인 최고를 공식 시상에 역으로 가져오지는 않습니다. 같은 종목은 공식 최고점 한 건, 세 종목 합계 최대 300점입니다. 이전 시상 자료로 새 공식 결과를 추측하지 않습니다.
- 4초 준비 후 진행자가 정한 시간 동안 입력을 받습니다. 기본 90초, 별빛 45초·선물탑 80초·예물 70초 이상으로 설정합니다. 선물탑 자체 75초, 집게 자체 60초 제한은 유지합니다. 마감 뒤 발사한 별은 정지까지 계산하고 탑은 확정한 층까지, 집게는 진행 중인 하강·이송까지 정산합니다. 새 입력은 받지 않습니다. 집게 마지막 주기와 네트워크 재시도를 고려해 기존 최대 15초 제출 여유를 유지합니다. 그 뒤 도착하는 결과 또는 강제 종료 전 미제출 결과는 유실될 수 있습니다.
- Firebase는 `official35/{roundId}/{uid}`와 `controlV4/awards35`를 사용합니다. 구형 촛불·시상 데이터 일괄 삭제나 DB 이전은 필요 없습니다. 기존 행사 도중 클라이언트를 섞지 말고 새 규칙과 새 사이트를 함께 적용한 다음 새 방에서 시험하세요. 규칙은 제출자와 기록 범위 등을 검사하며 실제 플레이는 각 기기에서 계산합니다. [Firebase 운영 안내](FIREBASE.md) · [진행자 안내](DEPLOY.md)

## 예물 물리 검증

`node tests/crane-balance.mjs`로 시드 1~20을 고정해 160회 하강했습니다. 시험 코드가 물체 위치를 읽어 일반 이동 입력으로 중심에 맞춥니다. 플레이 중의 자동 조준 기능은 없습니다. 혼합 배치에서는 시드마다 순서를 바꾸고 한 판에서 세 예물을 시도합니다. [시드별 좌표·높이·배출 결과](evidence/crane-balance.json)

| 조건 | 황금 | 유향 | 몰약 | 관찰 |
|---|---:|---:|---:|---|
| 단품 중심 | 20/20 | 20/20 | 20/20 | 세 가지 모두 90% 기준 통과 |
| 혼합 중심 | 19/20 | 20/20 | 19/20 | 두 실패 모두 충분히 들어 올리지 못함 |
| 가로로 −0.26 또는 +0.34 이탈 | 2/6 | 1/7 | 3/7 | 20회 중 14회 실패. 낮은 위치에 막힘 6, 기울어짐 3, 이송 중 미끄러짐 5 |
| 인형 중심 | — | — | — | 15/20. 양 2/4, 곰 3/4, 펭귄 4/4, 눈사람 4/4, 고양이 2/4 |

실패 원인은 목표물이 도달한 최대 높이를 이용한 분류입니다. 배출되지 않은 물체가 1.4를 넘으면 미끄러짐, 0.85를 넘으면 기울어짐, 나머지는 막힘으로 집계했습니다. 실제 충돌 영상의 수동 분류와 다를 수 있습니다. 기존 명세의 몰약 2/8과 표본·조건이 달라 승률 변화를 단정할 수 없습니다. 이번 혼합 표본에서 몰약과 황금은 같은 결과였습니다.

브라우저에서는 공식 시드 8과 시험용 시계를 사용했습니다. PC 방향키·스페이스와 휴대폰 크기의 터치 십자키·하강 버튼으로 각각 3/3 배출을 확인했습니다. 물체를 탭해도 이동하지 않았고 마지막 하강을 마감 뒤까지 처리했습니다. 참가자 실력이나 연령별 실제 성공 확률은 측정하지 않았습니다.

## 실행 기록

Windows에서 Node 24.24.0과 프로젝트의 Playwright, Chrome, Java 18 및 별도 로컬 Realtime Database 에뮬레이터를 사용했습니다. 명령 프롬프트에서 npm이 기본 경로에 없어 `package.json`의 스크립트에 기재된 Node 명령을 직접 실행했습니다. 테스트 방과 격리된 브라우저만 사용했습니다.

| 실행 명령 | 최종 결과 |
|---|---|
| `node --test tests/*.test.mjs` | 기준 86/86, 통합 91/91. 실패 0, 건너뜀 0 |
| `node tests/entry-ui.mjs --portable` | 진행자와 참가자 QR 해독, 채팅·공지, 첫 쪽지, 공식 순위·이동 경고, 이름과 편집 화면 통과 |
| `node tests/touch.mjs` 및 `node tests/touch.mjs --visual` | 오프라인 입장, 탭 이동, 5개 레이아웃, 지붕과 십자가, 트리, 말씀, 세 게임, PNG 저장 통과 |
| `node tests/local-emulator.mjs` | 규칙 77 + 10 + 101 = 188개 및 SDK 2·10·30·31 클라이언트 시나리오 통과 |
| `node tests/online-room.mjs` | Node 방 분리, 접속 한도, 좌석 경합, 채팅, 동시 점수와 종료 통과 |
| `node tests/peer-room.mjs` | 로컬 신호 연결로 실제 WebRTC 두 브라우저 컨텍스트, QR 입장, 채널 끊김·복구, 새로고침, 없는 방 거부 통과 |
| `node tests/tree-editor.mjs` 및 `node tests/model-wardrobe.mjs` | 공동 트리 표시, 6개 모델과 소품·의상 복원 통과 |
| `node tests/star-landing-browser.mjs` 및 `node tests/scene-fallback.mjs` | 별빛 정지 거리와 기록, 2D 대체 화면 3개 구역 9개 동선 통과 |
| `node tests/world-camera.mjs` | Chrome과 Edge에서 터치와 포인터, 카메라, 실내·외 시점 통과 |
| `node tests/accessibility.mjs` 및 `node tests/cat-sheet.mjs` | 스크롤, 코디, 큰 글씨, 화면 전환, 착석과 포즈, 고양이 20컷과 안경 12컷 렌더링 통과 |
| `node tests/crane-balance.mjs`, `node tests/crane-browser.mjs`, `node tests/tower-browser.mjs` | 물리 기준, 수동 입력, 배출, 연속 성공, 회복, 세 게임 마감 시험 통과 |
| `node tests/benchmark.mjs` | 아래 동일 장비 비교. PC 60 FPS 목표 미달 |
| `node tests/reentry.mjs` | 5회 반복 동안 10회 장소 전환, 게임 15회, 사진과 코디 각각 5회. 회차별 GC 후 DOM 이벤트 리스너 89개·화면 캔버스 2개 유지, JS 힙 20.6→22.0MB. [측정 원본](evidence/reentry.json) |
| `node scripts/build.mjs` | v3.5.0 단독 HTML 및 정적 Pages 파일 생성 성공 |

기존 12개 명령의 최종 결과는 성공 12, 실패 0, 미실행 0입니다. 새 브라우저·물리·측정 스크립트 8개는 성공 8, 실패 0, 미실행 0입니다. 첫 반복 시험에서 Playwright가 검사한 게임 요소를 계속 잡고 있었습니다. 힙에서 개발 도구의 참조를 확인하고 검사 직후 참조를 반환하도록 시험을 수정했습니다. 개발 중 WebRTC 새로고침이 다른 브라우저·에뮬레이터와 동시 실행할 때 한 번 15초를 초과했습니다. 제한 시간을 늘리지 않고 단독 실행해 통과했으며 원인은 확정하지 못했습니다. 최초 Edge 격리 프로세스 시작 실패 후 임시 프로필에서 재검증했습니다. 말씀 수집 승인 직후 화면 갱신 지연은 수정하고 두 브라우저에서 재현 절차를 통과했습니다.

기존 검사는 바뀐 계약에 맞게 갱신했습니다. 물체 클릭 조준을 금지하고 수동 입력만 시험합니다. 촛불 신규 쓰기는 거부로, 공식 기록은 공식 시상 결과(edition 5)로 기대값을 바꿨습니다. 새 탭과 이동 메뉴, 시점에서 십자가를 실제로 누르는 좌표를 반영했습니다.

## 화면과 성능

Windows / Intel Iris Xe / ANGLE D3D11 / Headless Chrome 157 / DPR 1, 오프라인 단독 파일. 같은 장비에서 각 버전별 한 번씩 입장 버튼부터 `town:sceneReady`까지 걸린 시간과 입장 후 광장 정지 상태의 약 5.1초간 RAF 호출 빈도를 기록했습니다. 네트워크를 통한 첫 다운로드 시간이나 실제 스마트폰의 화면 표시 속도와는 차이가 있습니다.

| CSS 화면 | v3.3.0 입장 / FPS | v3.5.0 입장 / FPS | 관찰 |
|---|---:|---:|---|
| 390×844 터치 에뮬레이션 | 636ms / 58.9 | 128ms / 57.4 | 3D 버퍼 폭 390px |
| 1366×768 PC | 550ms / 47.8 | 562ms / 54.4 | 3D 버퍼 폭 1,256px. 화면 글씨·조작은 원래 해상도 |

첫 통합본의 PC 측정은 39.4 FPS였습니다. 지속적으로 프레임이 느릴 때 WebGL 버퍼만 단계적으로 조절하고 안정화되면 복원하도록 변경했습니다. 한 번씩 측정한 결과에는 장비 부하와 캐시 영향이 포함됩니다. 초당 60프레임 유지, 회전·사진 시 최저 프레임, 실제 휴대폰 30프레임 달성은 확인하지 못했습니다. [기준 측정](evidence/3.3.0/) · [통합본 측정](evidence/3.5.0/)

PC 1366×768과 1920×1080, 모바일 세로 320×568·360×800·390×774·390×844·430×932, 가로 844×390과 태블릿 768×1024를 기능별로 나눠 확인했습니다. PC의 큰 화면에서 마을 높이를 520px로 제한하던 스타일을 수정했습니다.

### 렌더링 증빙

- [입장 전](evidence/3.3.0/entry390.jpg) · [입장 후](evidence/3.5.0/entry390.jpg) · [조이스틱과 미니맵](evidence/world/mobile.jpg) · [확대 지도](evidence/world/atlas.jpg) · [PC](evidence/world/desktop.jpg)
- 야외 [0°](evidence/world/orbit0.jpg) · [90°](evidence/world/orbit90.jpg) · [180°](evidence/world/orbit180.jpg) · [270°](evidence/world/orbit270.jpg) · [360°](evidence/world/orbit360.jpg) / [예배당](evidence/world/church.jpg) · [회전 한계](evidence/world/church-limit.jpg) / [카페](evidence/world/cafe.jpg) · [회전 한계](evidence/world/cafe-limit.jpg)
- 고양이 [이전 정면](evidence/3.3.0/cat390.jpg) · [이전 측면](evidence/3.3.0/cat-side390.jpg) · [변경 후 네 방향](evidence/cats.png) · [세 모델 안경](evidence/frames.png) · [320px 마지막 색상](evidence/world/style320.jpg) · [코디 저장](evidence/world/slots.jpg)
- [세 예물](evidence/gift-preview.jpg) · [PC 집게](evidence/crane1366.jpg) · [모바일 집게](evidence/crane390.jpg) · [가로](evidence/crane844.jpg) · [회수 결과](evidence/crane-result390.jpg) · [별빛](evidence/star-record.jpg) · [선물탑](evidence/tower-ribbon.jpg)
- [첫 쪽지 12번](evidence/verse12.jpg) · [공식 순위](evidence/official-ranking.jpg) · [전체 이동 경고](evidence/round-warning.jpg) · [진행자 공지](evidence/notice.jpg) · [사진](evidence/world/photo.jpg) · [큰 글씨](evidence/world/accessibility.jpg) · [간편 지도](evidence/world/simple-map.jpg)

## 행사 전 남은 검증과 배포 상태

**현장 리허설 미완료.** 실기기 iPhone Safari, Android 휴대폰, 행사장 무선망, 외부 PeerJS 연결 서비스와 운영 Firebase를 통한 다중 기기 시험은 실시하지 않았습니다. 2·10·30·31개 클라이언트는 한 PC의 가상 접속으로 정원과 경합을 확인한 수치입니다. 아동, 학생, 중장년, 진행자 역할별 화면 동선을 점검했으며 연령별 실제 참가자 사용성 평가는 진행하지 않았습니다.

현장에서는 진행자를 포함해 먼저 3~4명, 이어 10명, 마지막으로 최대 30명까지 늘려 QR 입장과 재접속, 트리·쪽지 동기화, 동시 착석과 점수 제출, 공지와 단체 이동을 확인해야 합니다. 진행자 브라우저 방은 탭 종료·새로고침 시 사라집니다. 절전과 탭 비활성화가 행사에 미치는 영향도 현장에서 확인해야 합니다.

배포 빌드는 `release/Christmas-Town-3.5.0.html`, `release/pages/`와 `release/build.json`입니다. 저장소의 기존 제외 규칙에 따라 로컬 산출물은 커밋하지 않습니다. 이 PR은 운영 브랜치 병합, 서비스 배포, Firebase 규칙 배포나 데이터 변경을 수행하지 않습니다.
