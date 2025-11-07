import 'dotenv/config';
import { Client, GatewayIntentBits } from 'discord.js';
import {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  VoiceConnectionStatus,
  entersState,
} from '@discordjs/voice';
import { Readable } from 'stream';

const { TOKEN, GUILD_ID, VOICE_CHANNEL_ID } = process.env;

// Kiểm tra biến môi trường
if (!TOKEN || !GUILD_ID || !VOICE_CHANNEL_ID) {
  console.error('❌ Thiếu TOKEN, GUILD_ID hoặc VOICE_CHANNEL_ID trong file .env');
  process.exit(1);
}

// Luồng “im lặng” giúp Discord không ngắt kết nối bot
class Silence extends Readable {
  _read() {
    this.push(Buffer.from([0xF8, 0xFF, 0xFE]));
  }
}

// Khởi tạo bot
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
});

client.once('ready', async () => {
  console.log(`✅ Bot đã đăng nhập: ${client.user.tag}`);

  try {
    const guild = await client.guilds.fetch(GUILD_ID);
    const channel = await guild.channels.fetch(VOICE_CHANNEL_ID);

    if (!channel || channel.type !== 2) {
      console.error('❌ VOICE_CHANNEL_ID không hợp lệ hoặc không phải voice channel');
      return;
    }

    const connection = joinVoiceChannel({
      channelId: VOICE_CHANNEL_ID,
      guildId: GUILD_ID,
      adapterCreator: guild.voiceAdapterCreator,
      selfDeaf: false,
      selfMute: false,
    });

    // Tạo player phát luồng im lặng
    const player = createAudioPlayer();
    const resource = createAudioResource(new Silence());
    player.play(resource);
    connection.subscribe(player);

    connection.on(VoiceConnectionStatus.Disconnected, async () => {
      console.log('⚠️ Bot bị ngắt kết nối, đang thử reconnect...');
      try {
        await entersState(connection, VoiceConnectionStatus.Connecting, 5_000);
      } catch {
        joinVoiceChannel({
          channelId: VOICE_CHANNEL_ID,
          guildId: GUILD_ID,
          adapterCreator: guild.voiceAdapterCreator,
          selfDeaf: false,
          selfMute: false,
        });
      }
    });

    console.log(`🎧 Bot đã vào phòng thoại: ${channel.name}`);
  } catch (error) {
    console.error('❌ Lỗi khi join voice channel:', error);
  }
});

client.login(TOKEN);
