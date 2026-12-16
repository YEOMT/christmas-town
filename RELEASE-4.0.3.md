# Christmas Town 4.0.3 · 언약의 여정

기준은 [4.0.2 병합 커밋](https://github.com/YEOMT/christmas-town/commit/623cf643056a5fb6414b59f213656df1e3b6f287)입니다. [진행자 안내](HOST-4.md)와 [Firebase 운영 안내](FIREBASE.md)를 함께 확인하세요.

## 달라진 진행

- 기존 여정관과 QR 모임에서 시작합니다. 여섯 시대에 걸쳐 퀴즈를 풀던 순서를 본편 다섯 장과 별도 보너스로 바꿨습니다. 매 장의 삽화와 낭독은 진행자가 직접 넘깁니다. PC와 휴대폰이 같은 장면을 봅니다.
- 한 장마다 네 문제를 풀고 팀별로 두 번 이동합니다. 8번에 정확히 멈추면 다음 대표가 이동과 동시에 길을 고릅니다. 첫 눈을 쓰면 일반길은 9번, 다리는 14번입니다. 중간 칸 효과가 없고, 18번 급행과 START 완주 보너스는 기존대로 처리합니다.
- 순서는 번개 두더지, 눈길 스키, 펭귄 볼링, 별빛 날리기, 예물 뽑기입니다. 마지막 선물탑은 보드와 퀴즈를 반복하지 않습니다. 기존 미니게임 물리, 공식 점수 기준과 마을 기록 저장소를 그대로 사용합니다.
- 팀 점수는 정답 누적 평균을 반올림한 차액으로 더합니다. 퀴즈 40점과 경기 40점을 다섯 번, 보너스 20점을 한 번 받아 보드 제외 최대 420점입니다. 미제출은 0점입니다. 선물탑 재경기나 무효는 보너스에만 적용합니다.
- 시상과 저장을 먼저 마칩니다. 공동 낭독부터 점수판과 시상 효과를 치웁니다. 요한복음 3:16 → 초청 → 자율 기도 → 감사 인사 → 마을 순입니다. 신앙 응답을 수집하는 버튼이나 저장 항목은 없습니다.

## 구현 위치와 내용 검수

| 검수할 내용 | 위치 및 확인 기준 |
| --- | --- |
| 말씀, 장면, 멘트 | [journey-readings.js](dist/journey-readings.js)의 `CHAPTERS`와 `CLOSING`입니다. 본문과 해설을 분리했습니다. 초청과 기도는 통합 패키지 본문을 기준으로 삼았습니다. |
| 문제 20개 | [JSON](Covenant_Journey_Quiz_20_Questions.json)과 [CSV](Covenant_Journey_Quiz_20_Questions.csv)입니다. 각 장 네 문제, 보기 네 개, 정답은 JSON에서 0~3, CSV에서 A~D입니다. |
| 정답 공개 | [covenant-host.js](dist/covenant-host.js)의 `cards`와 기본 은행입니다. 원본과 양식을 바꿀 때 두 파일과 이 모듈을 함께 고치고 단위 테스트를 실행합니다. 가져온 문항이 달라지면 원래 해설은 자동으로 붙지 않습니다. |
| 삽화 | [dist/art](dist/art) 아래 `cj-*.webp` 20장은 이번 패치용으로 AI 생성한 그림입니다. 실제 역사 사진이나 본문 인용과 구분합니다. 호스팅 이미지 요청 없이 단독 HTML에도 포함합니다. |
| 진행과 화면 | [party-core.js](dist/party-core.js), [party-client.js](dist/party-client.js), [party-pages.js](dist/party-pages.js), [journey.css](dist/journey.css)에서 상태 전환, PC와 휴대폰 화면, 입력과 내보내기를 담당합니다. |
| 경로와 점수 | [journey-tiles.js](dist/journey-tiles.js)는 거리와 이동 눈을 별개로 셉니다. [journey-board.js](dist/journey-board.js)는 확정된 `travelTrace`를 따라 곡선을 그립니다. [party-runner.js](dist/party-runner.js)는 보너스 시도도 새로 발급합니다. |
| 동기화 | [party-net.js](dist/party-net.js), [database.rules.json](database.rules.json), [party-relay.js](dist/party-relay.js), [party-preview.js](dist/party-preview.js)가 Firebase, 브라우저 방과 교회 서버, 혼자 연습을 지원합니다. |

### 예배 전 확인 목록

- [ ] 대한성서공회 성경전서 개역개정판의 웹 게시 허락은 운영자가 대화에서 확인했습니다. 허가서 원본과 교회 밖 공개 저장소, 내려받는 HTML 배포까지의 범위는 운영자가 대조해 주세요.
- [ ] 함께 읽는 구절은 [창세기 1:1](https://bible.bskorea.or.kr/bible/NKRV/GEN.1.1), [창세기 3:15](https://bible.bskorea.or.kr/bible/NKRV/GEN.3.15), [사무엘하 7:13](https://www.bskorea.or.kr/bible/korbibReadpage.php?back=yes&book=2sa&chap=7&sec=13&version=GAE), [미가 5:2](https://bible.bskorea.or.kr/bible/NKRV/MIC.5.2), [누가복음 2:11](https://bible.bskorea.or.kr/bible/NKRV/LUK.2.11), [고린도전서 15:3~4](https://bible.bskorea.or.kr/bible/NKRV/1CO.15.3), [요한복음 3:16](https://bible.bskorea.or.kr/bible/NKRV/JHN.3.16)입니다.
- [ ] 4장 공개 카드는 미가 5:2, [스가랴 9:9](https://bible.bskorea.or.kr/bible/NKRV/ZEC.9.9), [이사야 7:14](https://bible.bskorea.or.kr/bible/NKRV/ISA.7.14), [이사야 53:5](https://bible.bskorea.or.kr/bible/NKRV/ISA.53.5)입니다. 솔로몬의 성전 건축, 왕위의 약속과 그리스도에 대한 해석을 구분했습니다.
- [ ] 진행자가 정답 확인에서 보기를 점검한 뒤 화면을 공유합니다. 교역자는 초청 문안과 자율 기도 안내를 최종 검수합니다. 개인 결과 파일은 진행자가 보관합니다.

## 저장 형식과 배포 순서

1. 기본 마을 프로토콜은 4입니다. 진행 중인 판본 402는 그대로 마칩니다. 새 버전은 403으로 새 방을 만듭니다. 구 마을 점수와 행사 점수는 합치지 않습니다. 혼자 연습도 별도 세션 키를 사용합니다.
2. [규칙](database.rules.json)을 에뮬레이터에서 먼저 검증하고 운영 규칙을 보관한 뒤 승인된 변경만 게시합니다. 공식 반영은 진행자 탭의 트랜잭션에서 이루어집니다. 규칙은 단계, 팀 상태, 입력 경로와 시도 권한을 검사합니다. 물리 계산이나 JSON 원장 전체를 서버가 다시 계산하지는 않습니다.
3. 판본 403은 `chapter`, `stageKind`, `sceneVersion`, `sceneIndex`, `closingStep`, 팀별 `shortcutReady`를 복구합니다. 원장에 각 장 결과 5개와 `kind=bonus` 결과를 기록합니다. 무효 기록을 남겨도 합산에는 포함하지 않습니다.
4. 참가자에게 문제은행을 전송하지 않습니다. 정답과 해설은 공개 시점에만 상태에 넣습니다. 응답 원본은 입력 단계에서만 해당 기기와 진행자가 읽습니다. 기본 문제 양식은 공개 저장소에서 확인할 수 있습니다. 비공개 문항은 행사 때 진행자 파일로 가져오세요.
5. 실제 승인과 검수 후 PR을 병합하고 공개 주소의 [판본 파일](https://yeomt.github.io/christmas-town/town-build.json)을 확인합니다. 각 기기에서 새로고침 후 새 QR로 리허설합니다.
6. 복구할 때는 진행 중인 방과 기록을 보존합니다. 403 방을 먼저 마치고 저장한 다음 Pages를 기준 커밋으로 돌립니다. 두 판본을 지원하는 규칙은 유지할 수 있습니다. 규칙까지 되돌려야 한다면 403 세션이 모두 끝난 뒤 보관한 402 규칙을 검증하고 승인받아 복원합니다.
