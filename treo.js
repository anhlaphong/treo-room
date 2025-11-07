import { Client, GatewayIntentBits } from "discord.js";
import { joinVoiceChannel, createAudioPlayer, createAudioResource, StreamType } from "@discordjs/voice";
import "dotenv/config";
import { Readable } from "stream";

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
});

function createSilentAudio() {
  const buffer = Buffer.from([0xF8, 0xFF, 0xFE]); // Opus silent frame
  const stream = new Readable({
    read() {
      this.push(buffer);
      this.push(null);
    },
  });
  return createAudioResource(stream, { inputType: StreamType.Opus });
}

client.once("ready", async () => {
  console.log(`✅ Đăng nhập: ${client.user.tag}`);
  
  const guild = await client.guilds.fetch("ID_SERVER");
  const channel = await guild.channels.fetch("ID_VOICE_CHANNEL");

  const connection = joinVoiceChannel({
    channelId: channel.id,
    guildId: guild.id,
    adapterCreator: guild.voiceAdapterCreator,
  });

  const player = createAudioPlayer();
  const resource = createSilentAudio();
  player.play(resource);
  connection.subscribe(player);

  console.log("🎧 Bot đã vào voice và sẽ không bị kick nữa!");
});

client.login(process.env.TOKEN);
