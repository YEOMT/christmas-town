# Firebase 연결 안내 · 서버에 기록을 보관하는 인터넷 모임

**4.0.1-rc.1 기본 설정에서는 GitHub Pages에서 진행자 브라우저로 QR 모임을 열 수 있습니다.** [진행자 안내](DEPLOY.md)를 먼저 확인하세요. 이미 Firebase 모드로 운영 중이라면 새 캐릭터와 공식 기록이 저장되도록 함께 제공된 `database.rules.json`을 확인하고 갱신해 주세요. 여러 기기에서 **약속의 여정**을 연습할 때에는 Node 방과 브라우저 방도 지원합니다. Firebase로 여정 기록을 보관하려면 아래 설정이 필요합니다.

이 구성은 **GitHub Pages + Firebase Spark**를 사용합니다. 사이트 화면은 GitHub가 제공하고, Firebase의 익명 로그인과 Realtime Database가 같은 행사방의 사람·채팅·좌석·기록을 연결합니다. Node 서버를 켜 둔 컴퓨터나 Render 유료 서버는 필요하지 않습니다.

**현재 연결 상태**는 `dist/firebase-config.js`에서 확인합니다. 기본 `auto`에서 공개 설정 다섯 개를 모두 채우면 GitHub Pages의 새 모임은 Firebase를 사용합니다. 설정하지 않으면 GitHub Pages에서 WebRTC로 진행자 기기에 연결합니다. 이미 열린 방은 다른 방식으로 이전되지 않습니다.

아래 순서대로 무료 **Firebase Spark**를 연결합니다. 교회 Wi-Fi에서 운영할 때는 행사 PC의 **Node 서버**로도 공동 접속할 수 있습니다. 이때는 PC의 같은 네트워크용 주소로 만든 QR을 사용합니다. [교회 Wi-Fi 운영 순서](DEPLOY.md#교회-wi-fi에서-node-서버-사용)

## 비용이 생기지 않도록 유지할 설정

- Firebase 프로젝트 요금제를 **Spark**로 유지하고 결제 계정을 연결하지 않습니다.
- 이 프로젝트는 **Authentication의 익명 로그인**과 **Realtime Database**만 사용합니다. Cloud Functions, Cloud Run, App Hosting, Cloud Storage를 만들 필요가 없습니다.
- 공개 GitHub 저장소의 GitHub Pages를 사용합니다. 참가자 기록과 채팅은 GitHub에 저장하지 않습니다.

행사 전에 프로젝트의 사용량과 [동시 연결 한도](https://firebase.google.com/docs/database/usage/limits)를 확인하세요. 여러 탭을 열면 연결 수가 늘 수 있습니다. 예배당 정원 30명은 게임 내부의 제한입니다. [Firebase 가격표](https://firebase.google.com/pricing) · [Spark 요금제와 한도](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) · [GitHub Pages 무료 저장소 조건](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

## 새 프로젝트에 연결하는 순서

1. Firebase Console에서 전용 프로젝트를 만들고 **Spark**인지 확인합니다. 기존 다른 앱의 프로젝트와 데이터베이스를 덮어쓰지 않습니다.
2. 프로젝트에 웹 앱을 등록합니다. 웹 앱의 설정 객체에서 `apiKey`, `authDomain`, `databaseURL`, `projectId`, `appId`를 `dist/firebase-config.js`에 넣습니다. `databaseURL`은 다음 단계에서 만들어지는 실제 주소를 사용합니다.
3. **Authentication → 로그인 방법 → 익명**을 사용 설정합니다. 필요한 경우 승인된 도메인에 배포 주소의 호스트인 `yeomt.github.io`를 추가합니다. 참가자에게 Google 계정을 요구하지 않습니다. [익명 로그인 설정](https://firebase.google.com/docs/auth/web/anonymous-auth)
4. **Realtime Database**를 만들고 초기 보안 모드는 **잠금 모드**를 선택합니다. 서울 사용자를 위한 가까운 지역이 있으면 그 지역을 선택합니다. 생성된 데이터베이스 URL을 웹 설정에 넣습니다. [Realtime Database 웹 설정](https://firebase.google.com/docs/database/web/start)
5. Realtime Database의 **규칙** 탭에 이 폴더의 `database.rules.json` 전체를 넣고 게시합니다. 이 파일은 새로운 전용 데이터베이스용입니다. 다른 앱이 들어 있는 데이터베이스의 기존 규칙을 통째로 바꾸지 않습니다.
6. `PUBLIC_APP_URL`에 본인이 관리하는 HTTPS 게임 주소를 지정하세요. 저장소에 지정한 주소는 [크리스마스 타운](https://yeomt.github.io/christmas-town/)입니다. 이 주소의 운영 버전은 이번 로컬 검증본과 다를 수 있습니다. Node.js 22 이상에서 `npm ci` 후 `npm run build:standalone`으로 파일을 다시 만들고 `town-build.json`을 포함한 같은 버전의 `dist/` 폴더를 GitHub Pages에 배포합니다. 저장소의 Pages 워크플로는 main에 푸시하면 실행되므로 배포 승인 후 진행하세요. 첫 화면에서 **모임 만들기**를 누르고, 꾸미기를 마친 뒤 진행 화면의 QR을 다른 휴대폰으로 엽니다. 서로 다른 기기에서 같은 접속 인원·채팅·게임 진행을 보는지 확인합니다.

Firebase 웹 설정 객체는 공개 앱을 식별하는 값입니다. 서비스 계정 JSON, 개인 키, CLI 로그인 토큰을 이 파일이나 GitHub 저장소에 넣지 않습니다. 실제 데이터 쓰기 권한은 익명 인증 UID와 데이터베이스 규칙이 제한합니다.

CLI로 규칙을 게시할 때는 이 폴더에서 실행합니다. `PROJECT_ID`를 실제 전용 프로젝트 ID로 바꿉니다.

```powershell
firebase login
firebase deploy --only database --project PROJECT_ID
```

`firebase.json`에는 데이터베이스 규칙과 로컬 에뮬레이터만 정의되어 있습니다. 이 명령은 유료 서버나 함수를 만들지 않습니다.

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

## 로컬 검증

Node.js 22 이상에서 `npm ci`를 실행합니다. 자바와 로컬 Firebase Realtime Database 에뮬레이터가 필요합니다. 에뮬레이터 JAR이 기본 캐시에 없으면 `FIREBASE_DATABASE_EMULATOR_JAR` 환경 변수에 경로를 지정하고, 이미 실행 중이라면 `FIREBASE_DATABASE_EMULATOR_HOST`에 `127.0.0.1:포트`를 넣습니다. 아래 검사는 로컬 테스트용 `demo-` 네임스페이스에서만 데이터를 초기화합니다.

```powershell
npm test
npm run test:rules
npm run test:room
npm run test:peer
node tests/entry-ui.mjs
```

- 규칙 검사는 실제 Firebase SDK와 에뮬레이터의 모의 사용자 ID로 권한과 동시 접속을 검사합니다. 운영 Firebase 익명 인증과 HTTPS 배포 주소 검증은 따로 필요합니다.
- 방 검사는 Node 서버에 최대 31개 독립 연결을 만듭니다. 화면 검사는 LAN 주소가 있는 컴퓨터에서 Chrome 또는 Playwright Chromium으로 실제 두 가지 QR 화면을 판독하고 독립된 브라우저에서 입장과 양방향 채팅을 확인합니다.
- 실기기 점검은 행사장 Wi-Fi 및 이동통신을 함께 사용해 주세요. 휴대폰에서 QR 스캔, 채팅, 화면 잠금과 복귀, 예배당 입장, 쪽지와 장식 공유, 경기와 마감을 작은 모임부터 차례로 확인하세요.

### 4.0.1-rc.1 파티 연결과 업데이트 순서

- [진행자 안내](HOST-4.md) · [검증 범위](RELEASE-4.0.1.md). 이번 버전은 공개 웹 설정을 비워 두었습니다. 프로젝트의 웹 앱 설정과 익명 인증, HTTPS 주소, 새 RTDB 규칙이 모두 준비된 뒤 새 방을 만드세요. 서비스 계정이나 비공개 키를 소스에 넣지 마세요.
- **Firebase 모임에서 생성한 QR**에는 `via=firebase`가 붙습니다. 이 링크는 설정이 빠진 빌드에서 다른 종류의 방으로 연결되지 않습니다. PC와 폰에 같은 버전을 열고 방 이름과 팀, 현재 단계가 일치하는지 확인하세요.
- `towns/{room}/party/control`에 운영 탭을, `party/live/state`에 현재 단계와 라운드 기록을, `party/live/inputs`에 현재 입력을 둡니다. 여정관 입장 표시는 `party/visits/{uid}`에 현재 세션 ID로 기록하며, 진행자와 해당 사용자만 읽을 수 있습니다. 문제 파일은 `partyPrivate/{sessionId}`에 별도로 저장하고 일반 참가자의 읽기를 차단합니다. 연습 문제는 클라이언트에 포함되어 있으므로 행사 문제로 사용할 때는 파일을 따로 준비하세요.
- 기존 `official35` 기록은 여정의 점수와 분리합니다. 새 여정을 열기 전에 직전 시상의 결과 파일을 저장하세요. 이전 문제 파일 등은 방 데이터와 함께 보존될 수 있습니다. 행사 후 보존 기간에 맞추어 운영자가 불필요한 방 데이터를 정리하세요.
- 실제 인증 전 브라우저 두 창으로 시험하려면 로컬 에뮬레이터를 준비하고 PowerShell에서 `$env:PARTY_BROWSER_ONLY='1'`을 설정한 후 `npm run test:rules`를 실행하세요. 전체 규칙 검사에는 이 환경 변수를 해제합니다.

기존 행사가 끝난 뒤 별도 테스트 환경에 함께 제공한 규칙과 클라이언트를 적용해 보세요. 서로 다른 계정으로 QR 입장, 공지, 좌석, 쪽지, 공식 점수 제출과 시상까지 확인한 뒤 운영 규칙과 사이트를 함께 갱신하세요. 기존 규칙만 유지하면 새 필드와 기록 제출이 거부될 수 있습니다. 자동화 검증에는 로컬 에뮬레이터를 사용합니다. 실제 행사 방을 테스트에 쓰지 마세요.
