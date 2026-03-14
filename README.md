# Daily Check-in Slack Workflow App

팀원들의 일일 업무 체크인을 관리하는 슬랙 워크플로우 앱입니다.

## 기능

- 📋 **데일리 체크인 모달**: 어제 완료한 업무, 오늘 계획, 블로커, 컨디션 입력
- 📊 **팀 현황 보기**: 오늘 체크인한 팀원 현황 확인
- 🔔 **채널 알림**: 체크인 완료 시 지정된 채널에 자동 게시
- ⚡ **글로벌 단축키**: 어디서든 빠르게 체크인 가능

## 셋업 방법

### 1. Slack App 생성

1. [Slack API](https://api.slack.com/apps) 접속
2. **Create New App** → **From an app manifest** 선택
3. 워크스페이스 선택 후, `manifest.json` 내용 붙여넣기
4. **Create** 클릭

### 2. 토큰 발급

1. **OAuth & Permissions** → **Install to Workspace** 클릭
2. `Bot User OAuth Token` (`xoxb-...`) 복사
3. **Basic Information** → **App-Level Tokens** 에서 토큰 생성
   - 이름: `socket-mode`
   - Scopes: `connections:write` 추가
   - `App Token` (`xapp-...`) 복사
4. **Signing Secret** 복사

### 3. 환경 변수 설정

```bash
cp .env.example .env
```

`.env` 파일에 토큰 입력:
```
SLACK_BOT_TOKEN=xoxb-your-bot-token
SLACK_SIGNING_SECRET=your-signing-secret
SLACK_APP_TOKEN=xapp-your-app-token
CHECKIN_CHANNEL_ID=체크인을-게시할-채널-ID
```

### 4. 실행

```bash
npm install
npm start
```

## 사용 방법

1. **App Home 탭**: 앱을 열어서 "체크인 시작" 버튼 클릭
2. **글로벌 단축키**: `Cmd/Ctrl + K` → "Submit Daily Check-in" 검색
3. **팀 현황**: App Home에서 "팀 현황 보기" 버튼 클릭

## 체크인 항목

| 항목 | 설명 |
|------|------|
| 📌 어제 완료한 업무 | 전날 완료한 작업 내용 |
| 📋 오늘 계획한 업무 | 오늘 진행할 작업 계획 |
| 🚧 블로커/도움 필요 | 진행에 방해되는 요소나 도움이 필요한 사항 |
| 💪 오늘 컨디션 | 🔥 최고 / 😊 좋음 / 😐 보통 / 😔 피곤함 |

## 프로덕션 배포

본 앱은 인메모리 스토리지를 사용합니다. 프로덕션 환경에서는:

1. PostgreSQL, MongoDB 등 데이터베이스 연동 권장
2. Railway, Render, Heroku 등 PaaS에 배포
3. 환경변수 안전하게 관리

## 라이선스

MIT
