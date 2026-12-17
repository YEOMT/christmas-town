# Firebase 연결과 검증 · v4.0.5

공개 HTTPS 모임은 **dsclimb100**의 익명 인증과 [Realtime Database](https://console.firebase.google.com/project/dsclimb100/database/dsclimb100-default-rtdb/rules)를 사용합니다. 웹 앱 설정은 `dist/firebase-config.js`, 데이터베이스 주소는 `https://dsclimb100-default-rtdb.firebaseio.com`입니다. 2026년 12월 17일 새 시험 방에서 익명 로그인, QR 판독과 마을 입장이 성공했습니다. 공개 4.0.4와 로컬 4.0.5 모두 여정관을 열 때 `permission_denied`가 발생했습니다.

콘솔의 게시 규칙에서 `party/live/state/edition`이 402·403만 허용하는 조건을 확인했습니다. 저장소의 [규칙](database.rules.json)은 402·403·404를 허용합니다. 이 PR에서는 운영 규칙과 Pages를 변경하지 않았습니다. 운영 담당자가 규칙 변경 이력을 백업하고 현재 게시본과 전체 차이를 대조한 후 404 호환 규칙을 먼저 반영해야 합니다. 운영 중인 세션은 원래 버전으로 마치고 새 방을 만드세요. [배포 전 10분 확인과 복구](RELEASE-4.0.5.md)를 따르세요.

## 비용이 생기지 않도록 유지할 설정

- Firebase 프로젝트 요금제를 **Spark**로 유지하고 결제 계정을 연결하지 않습니다.
- 이 프로젝트는 **Authentication의 익명 로그인**과 **Realtime Database**만 사용합니다. Cloud Functions, Cloud Run, App Hosting, Cloud Storage를 만들 필요가 없습니다.
- 공개 GitHub 저장소의 GitHub Pages를 사용합니다. 참가자 기록과 채팅은 GitHub에 저장하지 않습니다.

행사 전에 프로젝트의 사용량과 [동시 연결 한도](https://firebase.google.com/docs/database/usage/limits)를 확인하세요. 여러 탭을 열면 연결 수가 늘 수 있습니다. 예배당 정원 30명은 게임 내부의 제한입니다. [Firebase 가격표](https://firebase.google.com/pricing) · [Spark 요금제와 한도](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) · [GitHub Pages 무료 저장소 조건](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

## 규칙 확인과 재게시

1. [Authentication](https://console.firebase.google.com/project/dsclimb100/authentication/settings)에서 익명 로그인이 켜져 있고 승인된 도메인에 `yeomt.github.io`가 있는지 확인합니다. 웹 앱 식별자만 공개합니다. 서비스 계정 파일과 로그인 토큰을 저장소, 화면 캡처, 로그에 남기지 마세요.
2. 진행 중인 행사를 마친 후 기존 규칙과 필요한 기록을 백업합니다. 로컬 검사를 먼저 실행하세요. `firebase.json`은 `database.rules.json`을 가리킵니다.
3. Firebase 콘솔에서 **Realtime Database → 규칙**으로 이동해 해당 파일 전체를 붙여 넣고 게시합니다. 또는 프로젝트 루트에서 권한이 있는 계정으로 아래 명령을 실행합니다. 한 가지 방법만 사용하면 됩니다.

```powershell
firebase login
firebase deploy --only database --project dsclimb100
```

4. 콘솔을 새로고침해 파일 일치를 확인하고 새 테스트 방에서 두 브라우저로 QR, 새로고침, 점수, 마감을 확인하세요. [Firebase CLI](https://firebase.google.com/docs/cli)와 [규칙의 상속 및 검증](https://firebase.google.com/docs/database/security/core-syntax)을 참고하세요.

## Firebase 모임 운영

1. 행사 컴퓨터에서 단일 HTML을 열고 **모임 만들기**를 누릅니다. 인터넷으로 공개된 게임의 버전과 통신 규약을 확인한 뒤 같은 탭에서 온라인 화면으로 이동합니다. 이 확인이 실패하면 공개 주소와 배포 상태를 살펴보세요. 파일에서 혼자 둘러보기와 연습은 계속할 수 있습니다.
2. 행사 이름을 입력하고 이름과 캐릭터를 확정합니다. 익명 로그인과 방 생성, 내 플레이어와 접속 표시를 서버가 확인한 다음 진행 화면에서 QR을 엽니다. 시작 파일의 **휴대폰으로 열기**는 일반 사이트 링크입니다. 친구들을 모으려면 진행 화면의 **QR 크게 띄우기**를 사용하세요.
3. 참가자가 휴대폰 카메라로 스캔하면 행사 이름이 붙은 꾸미기 화면이 열립니다. 초대 주소에는 방 코드 한 개만 들어갑니다. QR 또는 코드를 아는 사람은 입장할 수 있으니 행사 참석자에게만 보여 주세요.
4. 진행자는 첫 브라우저에서 계속 운영하세요. 진행자 권한은 최초 방 생성자의 익명 계정에 연결됩니다. 브라우저 데이터를 지우거나 다른 기기로 옮기면 복구가 어려워요. 기록 보존이 필요하면 비공개 브라우징을 피하세요.
5. 채팅을 잠시 멈추거나 단체 이동, 세 경기 시작, 순위 발표를 할 수 있습니다. 예배당은 진행자를 합쳐 최대 30명입니다. 마지막 경기 기록을 확인하고 순위를 발표한 뒤에 **모임 마감**을 누르세요. 마감하면 추가 입장과 점수 제출이 차단됩니다. 마감 후 새로고침하면 같은 코드로 다시 들어갈 수 없습니다.
6. 마감만으로 기존 데이터가 삭제되지는 않습니다. 행사 전에 주최자가 기록과 채팅을 보관할 기한을 정해 알려 주세요. 보관이 필요하면 권한이 있는 담당자만 해당 방 데이터를 내보내고, 기한이 끝나면 방 경로와 별도 보관본을 확인해 정리하세요.

### 연결 방식과 데이터 보존

- 기본 `BACKEND = 'auto'`는 같은 Wi-Fi의 로컬 주소에서 Node, 공개 HTTPS 주소에서는 설정된 Firebase를 사용합니다. 두 방식의 방과 기록은 서로 독립적입니다. 공개판에서는 온라인을 선택할 때만 공식 Firebase 웹 SDK를 불러옵니다. 행사 Wi-Fi에서 `www.gstatic.com`을 차단하지 않는지 확인하세요.
- 이전 버전에서 넘어올 때는 행사 종료 후 기존 규칙과 데이터를 백업하고 별도의 테스트 프로젝트에서 확인하세요. 웹 앱과 해당 규칙을 함께 변경하고 새 모임을 만드는 것을 권장합니다. 되돌리려면 백업한 규칙과 그 규칙을 사용하던 정적 웹 앱을 함께 복구하세요. GitHub Pages 배포는 Firebase 규칙을 변경하지 않습니다.
- 방별 경로는 `towns/{room}`입니다. 이전 `control`은 읽기 전용으로 남습니다. 3.5.0의 `controlV4`가 경기와 단체 이동, 채팅 일시 중지, 마감, 시상판을 관리합니다. `official35`에 경기별 참가자 기록을 보관합니다. `controlV4/awards35`는 공식 종목별 최고 점수로 산출한 시상판입니다(최대 300점). 지난 `finalResults`는 새 공식 점수에 합산하지 않습니다.
- `ribbons/{uid}/{location}`은 개인별 말씀 기록입니다. 여러 사람이 같은 쪽지를 찾아도 공동 수첩에는 한 장으로 집계합니다. 이전 `candles` 값은 무시하며 신규 기록은 차단합니다. 좌석과 정원은 각각 별도 예약을 쓰고, 접속 키와 함께 연결 종료 시 반납합니다.
- 규칙은 쓰는 사람의 권한과 기록 형식 및 점수 범위를 검사합니다. 경기 중 발생한 물리 동작은 참가자의 브라우저에서 계산합니다. 경기 결과는 친목 행사 기준으로 사용해 주세요.

### 언약의 여정

- 서버가 인증한 방 개설자의 UID와 현재 제어 탭이 일치해야 진행할 수 있습니다. 문제은행은 `partyPrivate`에 두고, 참여자는 공개 상태와 본인 입력만 구독합니다. 퀴즈 정답은 공개 단계에만 전송됩니다.
- `party/live` 트랜잭션이 팀별 합계·거리·보호막·진행 단계와 점수 원장을 함께 저장합니다. 주사위, 선물, 점수 계산은 진행자 앱이 담당합니다. 서버 규칙은 다른 참가자의 직접 변경과 재제출을 차단합니다. 임의로 변조한 진행자 코드나 참가자 물리 계산을 서버에서 재실행해 판별하지 않습니다.
- `edition=404`로 새 방을 여세요. 402·403 세션은 해당 클라이언트로 마칩니다. 진행 중인 판본을 바꾸지 않습니다. 404에서는 장마다 한 차례만 굴리며 진행 단계, 정답 공개 수, 장면 번호, 주사위 차례와 엔딩을 함께 검사합니다. 마을 통신 버전 4와 기존 공식 기록을 유지합니다.
- 앱 4.0.5도 마을 통신 4와 여정 404를 사용합니다. 명단 승계 정보는 기존 진행 상태 JSON에 보존하고, 입력 자격은 명단과 시도 ID로 검사합니다. 4.0.4 진행자는 승계 정보를 처리할 수 없으므로 참여 기기 전체를 같은 버전으로 맞추세요.
- 익명 계정은 브라우저 저장소에 묶입니다. 같은 프로필과 같은 주소로 다시 열고, 시크릿 창 또는 데이터 삭제를 피하세요. 행사 중에는 개설자 탭을 하나만 유지하세요. 운영 방을 마감해도 데이터는 남습니다.

## 로컬 검증

Node.js 22 이상에서 `npm ci`를 실행합니다. 자바와 로컬 Firebase Realtime Database 에뮬레이터가 필요합니다. 에뮬레이터 JAR이 기본 캐시에 없으면 `FIREBASE_DATABASE_EMULATOR_JAR` 환경 변수에 경로를 지정하고, 이미 실행 중이라면 `FIREBASE_DATABASE_EMULATOR_HOST`에 `127.0.0.1:포트`를 넣습니다. 아래 검사는 로컬 테스트용 `demo-` 네임스페이스에서만 데이터를 초기화합니다.

```powershell
npm test
npm run test:rules
npm run test:room
npm run test:peer
npm run test:covenant-multi
node tests/entry-ui.mjs
```

- 규칙 검사는 실제 Firebase SDK와 에뮬레이터의 모의 사용자 ID로 권한과 동시 접속을 검사합니다. 운영 Firebase 익명 인증과 HTTPS 배포 주소 검증은 따로 필요합니다.
- 방 검사는 Node 서버에 최대 31개 독립 연결을 만듭니다. 화면 검사는 LAN 주소가 있는 컴퓨터에서 Chrome 또는 Playwright Chromium으로 실제 두 가지 QR 화면을 판독하고 독립된 브라우저에서 입장과 양방향 채팅을 확인합니다.
- 실기기 점검은 행사장 Wi-Fi 및 이동통신을 함께 사용해 주세요. 휴대폰에서 QR 스캔, 채팅, 화면 잠금과 복귀, 예배당 입장, 쪽지와 장식 공유, 경기와 마감을 작은 모임부터 차례로 확인하세요.

`$env:PARTY_BROWSER_ONLY="1"`을 설정하고 `npm run test:rules`를 실행하면 Chrome 두 세션이 에뮬레이터에서 QR과 복구를 검사합니다. 전체 규칙 검사 전에는 이 환경 변수를 해제하세요. 두 검사는 실제 운영 계정에 접근하지 않습니다.
