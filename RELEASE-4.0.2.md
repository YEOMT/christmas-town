# Christmas Town v4.0.2 검증 기록

2026년 12월 16일 · 기준 main `1cb49d7d5101da899c7147d06d51d000d8eaced9` · [진행자 안내](HOST-4.md) · [Firebase 운영](FIREBASE.md) · [실행 결과 발췌](evidence/v4.0.2/verification.txt)

## 운영 환경

| 대상 | 확인 결과 |
| --- | --- |
| Firebase Authentication | dsclimb100에서 실제 익명 로그인 성공. 콘솔에 승인 도메인 yeomt.github.io를 추가하고 목록과 프로젝트 API에서 재확인 |
| Realtime Database | dsclimb100-default-rtdb에 [규칙](database.rules.json)을 콘솔로 게시. 편집기를 새로고침해 가져온 전체 텍스트가 규칙 커밋 `ed66888052e2db4f454965053ef8d072514ef931`과 일치 |
| 권한 | 비로그인 방 목록 요청 HTTP 401. 로그인한 참가자가 직접 팀 점수 및 주사위를 변경하거나 정답 은행을 읽는 시도 거부 |
| 운영 DB 리허설 | PC 1366×768과 모바일 390×844로 설정한 독립 Chrome 세션. 로컬 패치 파일을 테스트 주소로 서빙하고 실제 Firebase CDN SDK, 익명 인증, 운영 DB를 사용. 초대 QR 이미지 해독과 입장, 양측 재접속, 퀴즈, 보드 1·2회, SDK 연결 끊기와 복구, 경기 중 새로고침, 중복 시도 차단, 마을 복귀 확인 |
| 정리 | 두 차례의 운영 테스트 후 해당 방을 마감하고 일회용 익명 테스트 계정을 삭제. 마감된 테스트 방 기록은 보존 |
| GitHub Pages | 공개 `town-build.json` HTTP 200, 4.0.1-rc.1 / 통신 버전 4. main과 공개 사이트는 유지. 패치의 최종 공개 주소 검사는 병합 이후 필요 |

규칙 SHA-256은 `cf17ce963fcc2470b4f18a4663ed46b74f921123fe08e2ebeed072d83d5e6e7d`입니다. UTF-8, LF 기준으로 마지막 개행을 제외했습니다. CLI 로그인 없이 승인된 콘솔에서 게시했습니다. 유료 서비스나 새 서버를 추가하지 않았습니다.

호스트의 익명 UID와 제어 탭만 팀 점수와 주사위 확정 권한을 가집니다. RTDB가 입력 권한·범위·시점과 거래 충돌을 검사하고, 호스트가 누적 원장과 현재 팀 상태를 한 번에 저장합니다. 이 구조는 진행자 브라우저를 신뢰합니다. 변조된 진행자 앱이나 참가자의 물리 계산을 독립 서버가 재실행해 검증하지 않습니다. 이전 마을 공식 기록과 파티 점수는 별도로 유지합니다.

## 화면과 경기

[PC 여행판](evidence/v4.0.2/stage-1366-choices.jpg) · [모바일 4팀](evidence/v4.0.2/stage-390-choices.jpg) · [운영 DB 두 번째 굴림](evidence/v4.0.2/live-board-guest.jpg) · [시상대](evidence/v4.0.2/stage-1366-awards.jpg)

- START를 포함한 20칸을 시대마다 두 번씩 전진합니다. 위치와 보호막을 다음 시대까지 유지합니다. 정확한 도착과 통과 모두 한 바퀴당 20점입니다. 라운드별 퀴즈·경기 팀 평균은 각각 최대 40점이며 감점과 보너스는 별도입니다. 개인 순위는 퀴즈와 미니게임 성적으로 계산합니다.
- 호스트는 로비에서 이름을 바꾸고, 불참 대표를 교체하거나 대리 진행할 수 있습니다. 차례별 ID와 점수 사건 ID로 이전 굴림 재전송 및 이중 반영을 막습니다. 시상대와 CSV, JSON은 확정한 기록을 사용합니다.
- [별빛 날리기](evidence/v4.0.2/live-starlight.jpg)에서 각도와 힘을 고릅니다. main에서 38°·표시 96%로 선물 더미 충돌 직후 `drawStarCourseObject`의 `mark is not defined` 오류를 재현했습니다. 깨진 파편 그리기를 수정하고 비정상 수치와 충돌 반복, 마감 직후 물리 계산량을 제한했습니다. 같은 화면 입력을 공식 마감 조건으로 실행해 [1,373.7m 정지](evidence/v4.0.2/stop-38.png)와 1초 뒤 단일 기록을 확인했습니다. 뒤로 튕긴 경우 1,301.6m에서 643.4m로, 660.2m에서 0m로 돌아온 위치를 기록했습니다. 1,700m 도착도 확인했습니다.
- [측정 중단](evidence/v4.0.2/net-interruption.jpg)이 발생하면 진행자가 재경기·라운드 무효·중단 기록 0점 승인을 선택합니다. 고의 종료와 미제출은 구분합니다. 무효 시 해당 시대 점수와 말 위치를 되돌립니다.
- [스키](evidence/v4.0.2/arcade-ski-1366.jpg)는 40초간 기본 속도가 12에서 19를 거쳐 28까지 올라갑니다. 일반 60점, [황금 깃발](evidence/v4.0.2/snow-gold.jpg) 5개는 각 140점입니다. [주행 영상](evidence/v4.0.2/snow-ski.webm)
- [번개 두더지](evidence/v4.0.2/snow-start.jpg)는 본경기 3·2·1·START 전 입력을 무시합니다. 등장 후 기기 시각으로 반응을 측정합니다. [영상](evidence/v4.0.2/snow-reaction.webm)
- [펭귄 볼링](evidence/v4.0.2/arcade-bowling-1366.jpg)은 [회전](evidence/v4.0.2/snow-bowling-390.jpg) → [방향](evidence/v4.0.2/snow-direction.jpg) → [힘](evidence/v4.0.2/snow-power.jpg) 순으로 누릅니다. 14.5 거리의 10마리와 공을 고정 스텝으로 계산합니다. 75초 한 프레임 최대 두 번, 스트라이크 12점, 스페어 11점입니다. [투구 영상](evidence/v4.0.2/snow-bowling.webm)

## 로컬 검증

| 실행 | 결과 |
| --- | --- |
| npm ci, npm test, npm run build:standalone | 의존성 147개, 단위·회귀 테스트 111개 통과. 패키지, BUILD_ID, town-build.json 4.0.2와 마을 통신 버전 4 검사 |
| test:rules | RTDB 에뮬레이터에서 방 권한, 비공개 문제, 본인 입력, 위조·중복 차단, 30명 파티, 6시대, 호스트 복구, 늦은 합류, 재경기·무효·시상 복원 통과 |
| PARTY_BROWSER_ONLY=1 및 test:rules | 에뮬레이터에서 Chrome 두 세션의 실제 QR과 새로고침 검사. 이전 단계의 입력 삭제 시 경기 시작을 재요청하던 문제 수정 후 예기치 않은 거부 없음 |
| test:journey-board, test:journey-layout | 주사위 6면 × 6배경 × 6크기, 삽화 9개, 확대와 해제. 화면 조합 95개 검사 |
| test:journey-lan, test:party-tour | 초대와 팀 편성, 이름 변경, 두 번 굴림, 기록 복구. 단독 HTML에서 여섯 종목과 CSV·JSON, 마을 복귀와 결과 다시 보기 |
| test:arcade-layout, test:snow-screens, test:snow-record, test:star | 320×568부터 1920×1080까지 9개 크기, 터치·키 반복, 화면 가림, 반응 측정, 별빛 역방향과 마감. Chrome 영상 3개 |
| test:room, test:entry, test:peer, test:town-venues | LAN 2·10·30·31명, 초대 카드·프로젝터 QR, 캐릭터·채팅·교회 정원·말씀 12개·공식 기록, 로컬 시그널링 WebRTC, 3D와 간편 지도에서 여정관 및 세 연습 장소 도보 입장 |

회귀 테스트는 0→1, 19→20, 18→22, 39→40, 급행, 보호막, 동점 강탈, 나눔, 0점 하한과 원장 복원, 스키 80개 코스, 스트라이크·스페어·거터와 마지막 투구, 별빛 10·30·60·120fps를 포함합니다. 화면 자료의 네 팀과 시상 예시는 검사 데이터입니다. 실제 행사 참석자나 초대 코드를 게시하지 않았습니다.

## 공개 전 남은 확인

- 30명은 로컬 모의 접속입니다. 교회 Wi-Fi와 모바일 데이터에서 실제 iPhone Safari, Android Chrome, 진행 PC, 프로젝터의 동시 접속·오디오·저사양 성능·30명 장시간 부하는 검증하지 못했습니다. 12월 18일 행사장 리허설에서 마감과 재접속도 점검하세요.
- 병합 후 Pages 작업이 끝나면 [빌드 정보](https://yeomt.github.io/christmas-town/town-build.json)에서 4.0.2 / 4를 확인하고 공개 주소로 새 방을 열어 QR을 다시 시험하세요. 이전 세션을 진행 중에 바꾸지 마세요. 장애 시 같은 Wi-Fi의 Node 모임으로 새 QR을 발급할 수 있습니다.
- 말씀과 시대 순서, 본문과 사용허락 표시는 유지했습니다. 최종 목록을 받으면 [여정 데이터](dist/journey-readings.js)에서 제목·장절·본문·시대와 배경 연결을 검수하세요.
