require('dotenv').config();
const { App } = require('@slack/bolt');

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  socketMode: true,
  appToken: process.env.SLACK_APP_TOKEN,
});

// In-memory storage (replace with database for production)
const checkins = new Map();
const todayKey = () => new Date().toISOString().split('T')[0];

// App Home 화면
app.event('app_home_opened', async ({ event, client }) => {
  const today = todayKey();
  const userCheckin = checkins.get(`${event.user}-${today}`);

  await client.views.publish({
    user_id: event.user,
    view: {
      type: 'home',
      blocks: [
        {
          type: 'header',
          text: { type: 'plain_text', text: '📋 Daily Check-in', emoji: true }
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: userCheckin
              ? `✅ *오늘(${today}) 체크인 완료!*\n\n체크인 시간: ${userCheckin.timestamp}`
              : `❌ *오늘(${today}) 체크인 미완료*\n\n아래 버튼을 클릭하여 체크인하세요.`
          }
        },
        {
          type: 'divider'
        },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: { type: 'plain_text', text: '📝 체크인 시작', emoji: true },
              style: 'primary',
              action_id: 'open_checkin_modal'
            },
            {
              type: 'button',
              text: { type: 'plain_text', text: '📊 팀 현황 보기', emoji: true },
              action_id: 'view_team_status'
            }
          ]
        }
      ]
    }
  });
});

// 체크인 모달 열기
app.action('open_checkin_modal', async ({ ack, body, client }) => {
  await ack();

  await client.views.open({
    trigger_id: body.trigger_id,
    view: {
      type: 'modal',
      callback_id: 'checkin_submission',
      title: { type: 'plain_text', text: '일일 체크인' },
      submit: { type: 'plain_text', text: '제출' },
      close: { type: 'plain_text', text: '취소' },
      blocks: [
        {
          type: 'input',
          block_id: 'yesterday_work',
          element: {
            type: 'plain_text_input',
            action_id: 'input',
            multiline: true,
            placeholder: { type: 'plain_text', text: '어제 완료한 업무를 입력하세요' }
          },
          label: { type: 'plain_text', text: '📌 어제 완료한 업무' }
        },
        {
          type: 'input',
          block_id: 'today_plan',
          element: {
            type: 'plain_text_input',
            action_id: 'input',
            multiline: true,
            placeholder: { type: 'plain_text', text: '오늘 계획한 업무를 입력하세요' }
          },
          label: { type: 'plain_text', text: '📋 오늘 계획한 업무' }
        },
        {
          type: 'input',
          block_id: 'blockers',
          optional: true,
          element: {
            type: 'plain_text_input',
            action_id: 'input',
            multiline: true,
            placeholder: { type: 'plain_text', text: '도움이 필요한 부분이나 블로커가 있다면 입력하세요' }
          },
          label: { type: 'plain_text', text: '🚧 블로커/도움 필요 사항' }
        },
        {
          type: 'input',
          block_id: 'mood',
          element: {
            type: 'static_select',
            action_id: 'input',
            placeholder: { type: 'plain_text', text: '오늘 컨디션을 선택하세요' },
            options: [
              { text: { type: 'plain_text', text: '🔥 최고!' }, value: 'excellent' },
              { text: { type: 'plain_text', text: '😊 좋음' }, value: 'good' },
              { text: { type: 'plain_text', text: '😐 보통' }, value: 'okay' },
              { text: { type: 'plain_text', text: '😔 피곤함' }, value: 'tired' }
            ]
          },
          label: { type: 'plain_text', text: '💪 오늘 컨디션' }
        }
      ]
    }
  });
});

// 체크인 제출 처리
app.view('checkin_submission', async ({ ack, body, view, client }) => {
  await ack();

  const userId = body.user.id;
  const today = todayKey();
  const values = view.state.values;

  const checkinData = {
    userId,
    date: today,
    timestamp: new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }),
    yesterdayWork: values.yesterday_work.input.value,
    todayPlan: values.today_plan.input.value,
    blockers: values.blockers.input?.value || '없음',
    mood: values.mood.input.selected_option.value
  };

  // 체크인 저장
  checkins.set(`${userId}-${today}`, checkinData);

  // 채널에 체크인 메시지 전송
  const channelId = process.env.CHECKIN_CHANNEL_ID;
  if (channelId) {
    const moodEmoji = {
      excellent: '🔥',
      good: '😊',
      okay: '😐',
      tired: '😔'
    };

    await client.chat.postMessage({
      channel: channelId,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*<@${userId}>님의 데일리 체크인* ${moodEmoji[checkinData.mood]}`
          }
        },
        {
          type: 'section',
          fields: [
            {
              type: 'mrkdwn',
              text: `*📌 어제 완료:*\n${checkinData.yesterdayWork}`
            },
            {
              type: 'mrkdwn',
              text: `*📋 오늘 계획:*\n${checkinData.todayPlan}`
            }
          ]
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*🚧 블로커:* ${checkinData.blockers}`
          }
        },
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text: `제출 시간: ${checkinData.timestamp}`
            }
          ]
        }
      ]
    });
  }

  // DM으로 확인 메시지
  await client.chat.postMessage({
    channel: userId,
    text: `✅ 오늘(${today}) 데일리 체크인이 완료되었습니다!`
  });
});

// 팀 현황 보기
app.action('view_team_status', async ({ ack, body, client }) => {
  await ack();

  const today = todayKey();
  const todayCheckins = [];

  for (const [key, value] of checkins) {
    if (key.endsWith(today)) {
      todayCheckins.push(value);
    }
  }

  const statusText = todayCheckins.length > 0
    ? todayCheckins.map(c => `• <@${c.userId}> - ${c.timestamp}`).join('\n')
    : '오늘 아직 체크인한 팀원이 없습니다.';

  await client.views.open({
    trigger_id: body.trigger_id,
    view: {
      type: 'modal',
      title: { type: 'plain_text', text: '팀 체크인 현황' },
      close: { type: 'plain_text', text: '닫기' },
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*📊 ${today} 체크인 현황*\n\n총 ${todayCheckins.length}명 체크인 완료\n\n${statusText}`
          }
        }
      ]
    }
  });
});

// 글로벌 단축키: 체크인 제출
app.shortcut('submit_checkin', async ({ ack, shortcut, client }) => {
  await ack();

  await client.views.open({
    trigger_id: shortcut.trigger_id,
    view: {
      type: 'modal',
      callback_id: 'checkin_submission',
      title: { type: 'plain_text', text: '일일 체크인' },
      submit: { type: 'plain_text', text: '제출' },
      close: { type: 'plain_text', text: '취소' },
      blocks: [
        {
          type: 'input',
          block_id: 'yesterday_work',
          element: {
            type: 'plain_text_input',
            action_id: 'input',
            multiline: true,
            placeholder: { type: 'plain_text', text: '어제 완료한 업무를 입력하세요' }
          },
          label: { type: 'plain_text', text: '📌 어제 완료한 업무' }
        },
        {
          type: 'input',
          block_id: 'today_plan',
          element: {
            type: 'plain_text_input',
            action_id: 'input',
            multiline: true,
            placeholder: { type: 'plain_text', text: '오늘 계획한 업무를 입력하세요' }
          },
          label: { type: 'plain_text', text: '📋 오늘 계획한 업무' }
        },
        {
          type: 'input',
          block_id: 'blockers',
          optional: true,
          element: {
            type: 'plain_text_input',
            action_id: 'input',
            multiline: true,
            placeholder: { type: 'plain_text', text: '도움이 필요한 부분이나 블로커가 있다면 입력하세요' }
          },
          label: { type: 'plain_text', text: '🚧 블로커/도움 필요 사항' }
        },
        {
          type: 'input',
          block_id: 'mood',
          element: {
            type: 'static_select',
            action_id: 'input',
            placeholder: { type: 'plain_text', text: '오늘 컨디션을 선택하세요' },
            options: [
              { text: { type: 'plain_text', text: '🔥 최고!' }, value: 'excellent' },
              { text: { type: 'plain_text', text: '😊 좋음' }, value: 'good' },
              { text: { type: 'plain_text', text: '😐 보통' }, value: 'okay' },
              { text: { type: 'plain_text', text: '😔 피곤함' }, value: 'tired' }
            ]
          },
          label: { type: 'plain_text', text: '💪 오늘 컨디션' }
        }
      ]
    }
  });
});

// DM으로 체크인 명령어
app.message(/^(체크인|checkin)$/i, async ({ message, say, client }) => {
  await client.views.open({
    trigger_id: message.ts,
    view: {
      type: 'modal',
      callback_id: 'checkin_submission',
      title: { type: 'plain_text', text: '일일 체크인' },
      submit: { type: 'plain_text', text: '제출' },
      close: { type: 'plain_text', text: '취소' },
      blocks: []
    }
  }).catch(async () => {
    // trigger_id가 없는 경우 안내 메시지
    await say('App Home에서 "체크인 시작" 버튼을 클릭하거나, `/` 단축키에서 "Submit Daily Check-in"을 선택해주세요.');
  });
});

(async () => {
  await app.start(process.env.PORT || 3000);
  console.log('⚡️ Daily Check-in Bot is running!');
})();
