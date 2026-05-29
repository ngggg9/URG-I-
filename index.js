const express = require('express');

const app = express();
const config = require('./config.js')
app.get('/', (req, res) => {
res.send('EMOJI')
});

app.listen(3000, () => {
console.log('i`m ready');
});
require("dotenv").config();
const { Client, GatewayIntentBits, Collection } = require("discord.js");
const { readdirSync } = require("node:fs");
const { QuickDB, MongoDriver } = require("quick.db");
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildEmojisAndStickers,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildWebhooks,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildIntegrations,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessageReactions,
  ],
});


const connectToDatabase = () => {
  return new Promise(async (resolve, reject) => {
    try {
      const mongoDriver = new MongoDriver(process.env.MONGO_URI);
      await mongoDriver.connect();
      const db = new QuickDB({ driver: mongoDriver });
      resolve(db);
    } catch (error) {
      reject(error); 
    }
  });
};
client.on('voiceStateUpdate', (Old, New) => {

  if(Old.id !== client.user.id) return;
  if(New.channelId !== config.voice) {

    New.channel.leave()
    let channel = client.channels.cache.get(config.voice)
    channel.join()

  }


})

connectToDatabase()
  .then((db) => {
    client.db = db;
  })
  .catch((error) => {
    console.error("حدث خطأ أثناء الاتصال بقاعدة البيانات:", error);
  });
module.exports = client;
client.commands = new Collection();
client.aliases = new Collection();
client.config = require("./config.js");
readdirSync("./commands").forEach(async (dir) => {
  const commands = readdirSync(`./commands/${dir}/`).filter((file) =>
    file.endsWith(".js")
  );

  commands.map((cmd) => {
    let file = require(`./commands/${dir}/${cmd}`);

    let name = file.name || "No command name.";
    let aliases = file.aliases || [];
    let option = name == "No command name." ? "❌" : "✅";

    if (name != "No command name.") {
      client.commands.set(name, file);
      if (aliases.length < 1) return;
      aliases.forEach((alias) => {
        client.aliases.set(alias, file);
      });
    } else {
      if (aliases.length < 1) return;
      aliases.forEach((alias) => {
        client.aliases.set(alias, file);
      });
    }

    console.log(`Loaded Command ${option} | ${name}`);
  });
});

readdirSync("./events").forEach(async (file) => {
  const event = require(`./events/${file}`);
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args));
  } else {
    client.on(event.name, (...args) => event.execute(...args));
  }
});

process.on("unhandledRejection", (e) => {
  console.log(e);
});
process.on("uncaughtException", (e) => {
  console.log(e);
});
process.on("uncaughtExceptionMonitor", (e) => {
  console.log(e);
});

setTimeout(() => {
  if (!client || !client.user) {
    console.log("Client Not Login, Process Kill")
    process.kill(1);
  } else {
    console.log("Client Login")
  }
}, 50 * 1000 * 60);


client.login(process.env.TOKEN);


const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, InteractionType } = require('discord.js');
const db = new QuickDB();


client.on('messageCreate', message => {
  if (message.content === '!embed') {
    const embed = new EmbedBuilder()
      .setColor(0x0099ff)
      .setTitle('قائمة الخيارات')
      .setDescription('يرجى اختيار أحد الخيارات التالية:');

    const row = new ActionRowBuilder()
      .addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('select')
          .setPlaceholder('اختر خياراً')
          .addOptions([
            {
              label: 'رصيد',
              description: 'عرض الرصيد الحالي',
              value: 'balance',
            },
            {
              label: 'سحب',
              description: 'سحب مبلغ من الرصيد',
              value: 'withdraw',
            },
            {
              label: 'تحويل',
              description: 'تحويل مبلغ إلى مستخدم آخر',
              value: 'transfer',
            },
            {
              label: 'ايداع',
              description: 'إيداع مبلغ في الرصيد',
              value: 'deposit',
            },
          ]),
      );

    message.channel.send({ embeds: [embed], components: [row] });
  }
});

client.on('interactionCreate', async interaction => {
  if (interaction.isStringSelectMenu()) {
    const wolf = interaction; // Renaming for consistency with your provided code
    const selectedValue = interaction.values[0];

    if (selectedValue === 'balance') {
      let user = wolf.user;
      let member = await interaction.guild.members.cache.get(user.id);
      let cash = (await client.db.get(`cash_${member?.id}`)) || 0;
      let bank = (await client.db.get(`bank_${member?.id}`)) || { balance: 0 };
      let paused = await client.db.get(`paused_${user.id}`);

      let pausedEmbed = new EmbedBuilder()
        .setColor("DarkRed")
        .setAuthor({ name: user.username, iconURL: user.displayAvatarURL({ dynamic: true }) })
        .setDescription(`**__— عـزيـزي الـمـواطـن .

        — تـم إيـقـاف خـدمـاتـك يـجـب عـلـيـك مـراجـعـة الـمـركـز فـي أقـرب وقـت .__**`);

      if (paused) {
        return wolf.reply({ embeds: [pausedEmbed], ephemeral: true });
      }

      let balanceEmbed = new EmbedBuilder()
        .setColor("Gold")
        .setAuthor({ name: user.username, iconURL: user.displayAvatarURL({ dynamic: true }) })
        .setDescription(`**__— أهـلا بـك فـي مـصـرف الـرافـديـن .

        — تـم إسـتـعـلام عـن حـسـابـك الـمـصـرفـي ونـود نـبـلـغـك بـأن رصـيـدك الـحـالـي هـو .

        — الـكـاش = ${cash} .

        — الـبـنـك = ${bank.balance} .

        — الإجـمـالـي = ${cash + bank.balance} .

        — وزارة الـمـالـيـة .__**`)
        .setFooter({ text: wolf.guild.name, iconURL: wolf.guild.iconURL({ dynamic: true }) });

      await wolf.reply({ embeds: [balanceEmbed], ephemeral: true });
    } else if (selectedValue === 'withdraw') {
      const modal = new ModalBuilder()
        .setCustomId('withdrawModal')
        .setTitle('سحب مبلغ');

      const amountInput = new TextInputBuilder()
        .setCustomId('withdrawAmount')
        .setLabel('أدخل المبلغ الذي تريد سحبه')
        .setStyle(TextInputStyle.Short);

      const row = new ActionRowBuilder().addComponents(amountInput);
      modal.addComponents(row);

      await interaction.showModal(modal);
    } else if (selectedValue === 'deposit') {
      const modal = new ModalBuilder()
        .setCustomId('depositModal')
        .setTitle('إيداع مبلغ');

      const amountInput = new TextInputBuilder()
        .setCustomId('depositAmount')
        .setLabel('أدخل المبلغ الذي تريد إيداعه')
        .setStyle(TextInputStyle.Short);

      const row = new ActionRowBuilder().addComponents(amountInput);
      modal.addComponents(row);

      await interaction.showModal(modal);
    }
  } else if (interaction.type === InteractionType.ModalSubmit) {
    if (interaction.customId === 'withdrawModal') {
      const amount = parseInt(interaction.fields.getTextInputValue('withdrawAmount'));

      let user = interaction.user;
      let member = await interaction.guild.members.cache.get(user.id);
      let cash = (await client.db.get(`cash_${member?.id}`)) || 0;
      let bank = (await client.db.get(`bank_${member?.id}`)) || { balance: 0 };

      if (amount > bank.balance) {
        await interaction.reply({ content: 'المبلغ المدخل أكبر من الرصيد في البنك.', ephemeral: true });
      } else {
        bank.balance -= amount;
        cash += amount;
        await client.db.set(`bank_${user.id}`, bank);
        await client.db.set(`cash_${user.id}`, cash);

        let successEmbed = new EmbedBuilder()
          .setColor("Green")
          .setAuthor({ name: user.username, iconURL: user.displayAvatarURL({ dynamic: true }) })
          .setDescription(`**__— تم سحب ${amount} بنجاح.

          — الرصيد الحالي في الكاش = ${cash}.

          — الرصيد الحالي في البنك = ${bank.balance}.

          — وزارة المالية .__**`)
          .setFooter({ text: interaction.guild.name, iconURL: interaction.guild.iconURL({ dynamic: true }) });

        await interaction.reply({ embeds: [successEmbed] });
      }
    } else if (interaction.customId === 'depositModal') {
      const amount = parseInt(interaction.fields.getTextInputValue('depositAmount'));

      let user = interaction.user;
      let member = await interaction.guild.members.cache.get(user.id);
      let cash = (await client.db.get(`cash_${member?.id}`)) || 0;
      let bank = (await client.db.get(`bank_${member?.id}`)) || { balance: 0 };

      if (amount > cash) {
        await interaction.reply({ content: 'المبلغ المدخل أكبر من الرصيد في الكاش.', ephemeral: true });
      } else {
        bank.balance += amount;
        cash -= amount;
        await client.db.set(`bank_${user.id}`, bank);
        await client.db.set(`cash_${user.id}`, cash);

        let successEmbed = new EmbedBuilder()
          .setColor("Green")
          .setAuthor({ name: user.username, iconURL: user.displayAvatarURL({ dynamic: true }) })
          .setDescription(`**__— تم إيداع ${amount} بنجاح.

          — الرصيد الحالي في الكاش = ${cash}.

          — الرصيد الحالي في البنك = ${bank.balance}.

          — وزارة المالية .__**`)
          .setFooter({ text: interaction.guild.name, iconURL: interaction.guild.iconURL({ dynamic: true }) });

        await interaction.reply({ embeds: [successEmbed], dynamic: true });
      }
    }
  }
});

