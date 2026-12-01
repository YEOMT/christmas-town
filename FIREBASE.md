# GitHub Pages와 Firebase 무료 운영

이 구성은 **GitHub Pages + Firebase Spark**를 사용합니다. 사이트 화면은 GitHub가 제공하고, Firebase의 익명 로그인과 Realtime Database가 같은 행사방의 사람·채팅·좌석·기록을 연결합니다. Node 서버를 켜 둔 컴퓨터나 Render 유료 서버는 필요하지 않습니다.

**현재 연결 상태:** 공개 주소는 [크리스마스 타운](https://yeomt.github.io/christmas-town/)입니다. Firebase 전용 프로젝트 설정은 아직 연결 전이며, 이 상태의 공개본은 **혼자 둘러보기**와 미니게임 개인 체험을 제공합니다. 서로 다른 기기 사이의 동시 입장·채팅·공유 랭킹은 아래 Firebase 설정을 마쳐야 켜집니다. 웹 설정이 비어 있을 때 함께 접속한 것처럼 표시하거나 공유 QR을 만들지 않습니다.

## 비용이 생기지 않도록 유지할 설정

- Firebase 프로젝트 요금제를 **Spark**로 유지하고 결제 계정을 연결하지 않습니다.
- 이 프로젝트는 **Authentication의 익명 로그인**과 **Realtime Database**만 사용합니다. Cloud Functions, Cloud Run, App Hosting, Cloud Storage를 만들 필요가 없습니다.
- 공개 GitHub 저장소의 GitHub Pages를 사용합니다. 참가자 기록과 채팅은 GitHub에 저장하지 않습니다.

2026년 12월 1일 확인 기준, Spark Realtime Database의 무료 한도는 **동시 연결 100개, 저장 1GB, 월 다운로드 10GB**입니다. 여러 탭을 열면 연결 수가 늘 수 있습니다. 30명 예배당은 앱의 공간 정원이며 Firebase 전체 서비스 정원과 별도입니다. 한도 초과 시 해당 서비스가 제한될 수 있으므로 행사 전에 Firebase 사용량을 확인하세요. 결제 계정을 연결하면 Blaze로 전환될 수 있습니다. [Firebase 가격표](https://firebase.google.com/pricing) · [Spark 요금제와 한도](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) · [GitHub Pages 무료 저장소 조건](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

## 새 프로젝트에 연결하는 순서

1. Firebase Console에서 전용 프로젝트를 만들고 **Spark**인지 확인합니다. 기존 다른 앱의 프로젝트와 데이터베이스를 덮어쓰지 않습니다.
2. 프로젝트에 웹 앱을 등록합니다. 웹 앱의 설정 객체에서 `apiKey`, `authDomain`, `databaseURL`, `projectId`, `appId`를 `dist/firebase-config.js`에 넣습니다. `databaseURL`은 다음 단계에서 만들어지는 실제 주소를 사용합니다.
3. **Authentication → 로그인 방법 → 익명**을 사용 설정합니다. 필요한 경우 승인된 도메인에 배포 주소의 호스트인 `yeomt.github.io`를 추가합니다. 참가자에게 Google 계정을 요구하지 않습니다. [익명 로그인 설정](https://firebase.google.com/docs/auth/web/anonymous-auth)
4. **Realtime Database**를 만들고 초기 보안 모드는 **잠금 모드**를 선택합니다. 서울 사용자를 위한 가까운 지역이 있으면 그 지역을 선택합니다. 생성된 데이터베이스 URL을 웹 설정에 넣습니다.
5. Realtime Database의 **규칙** 탭에 이 폴더의 `database.rules.json` 전체를 넣고 게시합니다. 이 파일은 새로운 전용 데이터베이스용입니다. 다른 앱이 들어 있는 데이터베이스의 기존 규칙을 통째로 바꾸지 않습니다.
6. 변경한 `dist` 파일을 GitHub Pages에 배포합니다. 첫 화면에서 **모임 만들기**를 누르고, 꾸미기를 마친 뒤 진행 화면의 QR을 다른 휴대폰으로 엽니다. 서로 다른 기기에서 같은 접속 인원·채팅·게임 진행을 보는지 확인합니다.

Firebase 웹 설정 객체는 공개 앱을 식별하는 값입니다. 서비스 계정 JSON, 개인 키, CLI 로그인 토큰을 이 파일이나 GitHub 저장소에 넣지 않습니다. 실제 데이터 쓰기 권한은 익명 인증 UID와 데이터베이스 규칙이 제한합니다.

CLI로 규칙을 게시할 때는 이 폴더에서 실행합니다. `PROJECT_ID`를 실제 전용 프로젝트 ID로 바꿉니다.

```powershell
firebase login
firebase deploy --only database --project PROJECT_ID
```

`firebase.json`에는 데이터베이스 규칙과 로컬 에뮬레이터만 정의되어 있습니다. 이 명령은 유료 서버나 함수를 만들지 않습니다.

## 행사 진행과 기록

진행자가 만든 행사방의 QR을 타고 들어온 참가자끼리 모입니다. 처음 접속한 브라우저는 익명 UID를 받고, 같은 브라우저의 저장된 로그인으로 다시 돌아올 수 있습니다. 진행자는 모임을 만든 UID에 고정되어 있습니다. 다른 참가자가 진행자의 경기를 종료하거나 시상 결과를 바꿀 수 없습니다.

모임 생성 정보, 최고 기록, 채팅과 트리 장식은 Firebase에 보관됩니다. 캐릭터 프로필·움직임은 본인의 경로에만 쓰며, 연결이 끊기면 접속 표시와 예약한 예배당 자리가 해제됩니다. 자리와 예배당 입장 슬롯은 트랜잭션으로 예약하여 동시에 같은 자리를 고르는 충돌을 처리합니다.

개인 최고 기록의 원점수는 참가자의 브라우저가 계산합니다. 규칙은 기록의 소유자, 허용되는 종목, 값의 범위와 구조를 검사합니다. 경기 입력 전체를 서버가 재현하는 대회용 부정행위 판정은 포함하지 않습니다. 일반 행사에서는 점수 경쟁과 말씀 체험을 함께 즐기는 용도로 사용하세요.

## 데이터 구조와 권한

모든 경로는 `towns/{방 코드}/` 아래에 있습니다. 루트의 전체 방 목록은 공개하지 않습니다. 초대 코드를 아는 인증된 사용자가 방 정보를 확인한 뒤 자신의 참가 자격을 만들 수 있습니다.

| 경로 | 쓰기 권한과 역할 |
|---|---|
| `meta` | 생성자가 한 번 설정한 이름·UID·생성 시간. 값 변경과 삭제 차단 |
| `members/{uid}` | 로그인한 본인의 참가 자격만 생성 |
| `players/{uid}`, `presence/{uid}` | 본인의 캐릭터·접속 상태만 변경 |
| `records/{uid}` | 본인의 최고 기록만 변경. 종목·점수·시간 범위 검사 |
| `control` | 생성자만 본경기와 최종 시상 변경 |
| `finished/{roundId}/{uid}` | 해당 라운드가 시작될 때 참가한 본인만 완료 표시 |
| `chat`, `ornaments` | 본인 이름표의 새 메시지·장식 추가. 기존 항목 덮어쓰기 차단 |
| `seats`, `churchSlots` | 0~29의 빈자리만 점유하고 자기 자리만 해제 |

`database.rules.json`은 상위 경로 전체 쓰기를 허용하지 않습니다. 읽기는 참여한 방의 관련 데이터에 한정합니다. [Realtime Database 보안 규칙](https://firebase.google.com/docs/database/security)

## 로컬 규칙 검증

`tests/firebase-rules.emulator.mjs`는 실제 Realtime Database 에뮬레이터를 대상으로 테스트합니다. 외부 데이터베이스 URL은 거부하고 `127.0.0.1` 또는 `localhost`에서만 실행됩니다. 테스트용 `demo-christmas-town-rules` 네임스페이스를 초기화하며 실제 행사 데이터에는 연결하지 않습니다.

공식 Firebase CLI와 Java를 설치한 환경에서는 다음과 같이 실행할 수 있습니다.

```powershell
firebase emulators:start --only database --project demo-christmas-town-rules
```

다른 터미널에서:

```powershell
$env:FIREBASE_DATABASE_EMULATOR_HOST = '127.0.0.1:9000'
node tests/firebase-rules.emulator.mjs
```

검사에는 미인증 읽기 차단, 타인 캐릭터·기록 변경 차단, 진행자 권한, 같은 자리 동시 점유 방지 규칙, 30개 슬롯 범위, 늦게 들어온 참가자의 기존 라운드 완료 차단, 방 생성 재시도와 메시지 길이 제한이 포함됩니다. 실제 휴대폰 30대의 접속 품질과 행사장 무선망은 별도로 리허설합니다.
