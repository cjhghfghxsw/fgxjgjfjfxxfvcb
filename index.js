import {
    Client,
    GatewayIntentBits,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} from 'discord.js';
import 'dotenv/config';
import { sendMessages } from './messages.js';
import { warnings } from './warnings.js';
import fs from 'fs';
import path from 'path';

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const assistantsRoleId = '1402365744632692796';
const managerRoleIds = ['1403030433704181770', ''];
const dbPath = path.resolve('db.json');

client.once('ready', () => {
    if (!client.user) {
        console.error('client.user is undefined!');
        return;
    }
    const now = new Date().toLocaleString();
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`Bot is online`);
    console.log(`👤 Username: ${client.user.username}`);
    console.log(`🆔 User ID: ${client.user.id}`);
    console.log(`⏰ Login time: ${now}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
});

client.on('interactionCreate', async interaction => {
    if (interaction.commandName === 'removewarn') {
        if (!managerRoleIds.some(roleId => interaction.member.roles.cache.has(roleId))) {
            await interaction.reply({ content: 'Only managers can use this command.', flags: 64 });
            return;
        }
        const user = interaction.options.getUser('user');
        const warnId = interaction.options.getInteger('warnid');
        let db = { warnings: [] };
        try {
            db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
        } catch {}
        const userWarnings = db.warnings.filter(w => w.userId === user.id);
        if (userWarnings.length === 0) {
            await interaction.reply({ content: 'This user has no warnings.'});
            return;
        }
        if (warnId < 1 || warnId > userWarnings.length) {
            await interaction.reply({ content: 'Invalid warn ID.'});
            return;
        }
        const toRemove = userWarnings[warnId - 1];
        db.warnings = db.warnings.filter(w => w !== toRemove);
        fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
        await interaction.reply({ content: `Removed warning #${warnId} for <@${user.id}>.`});
        return;
    }
    if (interaction.commandName === 'mention') {
        const mineSupportChannelId = process.env.MINE_SUPPORT_CHANNEL_ID;
        if (interaction.channel.id !== mineSupportChannelId) {
            await interaction.reply({ content: 'You can only use this command in the Mine Support channel.', flags: 64, euphernal: true });
            return;
        }
        await interaction.channel.send({
            content: `**Hey** ||<@&${assistantsRoleId}>||,\n**<@${interaction.user.id}> needs help!**`,
            allowedMentions: { roles: [assistantsRoleId], users: [interaction.user.id] }
        });
        return;
    }
    if (interaction.isButton()) {
        if (!interaction.member || !managerRoleIds.some(roleId => interaction.member.roles.cache.has(roleId))) {
            await interaction.reply({ content: 'Only managers can respond to block requests.', flags: 64 });
            return;
        }
        const oldEmbed = interaction.message.embeds[0];
        const userId = interaction.customId.split('_').pop();
        if (interaction.customId.startsWith('block_approve_')) {
            const blockedRoleId = '1403030279425364110';
            try {
                const member = await interaction.guild.members.fetch(userId);
                await member.roles.add(blockedRoleId);
            } catch (err) {
                console.error('Failed to assign blocked role:', err);
            }
            const newEmbed = EmbedBuilder.from(oldEmbed)
                .setTitle('✅ Block Approved')
                .setColor(0x00ff00)
                .setTimestamp();
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('block_approve_disabled')
                    .setLabel('Approve')
                    .setStyle(ButtonStyle.Success)
                    .setDisabled(true),
                new ButtonBuilder()
                    .setCustomId('block_deny_disabled')
                    .setLabel('Deny')
                    .setStyle(ButtonStyle.Danger)
                    .setDisabled(true)
            );
            await interaction.update({ embeds: [newEmbed], components: [row] });
            return;
        }
        if (interaction.customId.startsWith('block_deny_')) {
            const newEmbed = EmbedBuilder.from(oldEmbed)
                .setTitle('❌ Block Denied')
                .setColor(0xff0000)
                .setTimestamp();
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('block_approve_disabled')
                    .setLabel('Approve')
                    .setStyle(ButtonStyle.Success)
                    .setDisabled(true),
                new ButtonBuilder()
                    .setCustomId('block_deny_disabled')
                    .setLabel('Deny')
                    .setStyle(ButtonStyle.Danger)
                    .setDisabled(true)
            );
            await interaction.update({ embeds: [newEmbed], components: [row] });
            return;
        }
        return;
    }
    if (!interaction.isChatInputCommand()) return;
    if (['tag', 'warn', 'block'].includes(interaction.commandName)) {
        if (!interaction.member.roles.cache.has(assistantsRoleId) && !interaction.member.roles.cache.has(managerRoleIds[0])) {
            await interaction.reply({ content: 'You do not have permission to use this command.', flags: 64 });
            return;
        }
    }
    if (interaction.commandName === 'unblock') {
        if (!managerRoleIds.some(roleId => interaction.member.roles.cache.has(roleId))) {
            await interaction.reply({ content: 'Only managers can use this command.', flags: 64 });
            return;
        }
    }
    if (['send', 'tag'].includes(interaction.commandName)) {
        const value = interaction.options.getString('value');
        const lang = interaction.options.getString('lang');
        let messageObj = sendMessages[value];
        let message = messageObj && messageObj[lang] ? messageObj[lang] : messageObj['en'];
        message = message.replace('${sender}', `<@${interaction.user.id}>`);
        await interaction.reply({ content: 'Message sent!', flags: 64 });
        await interaction.channel.send({ content: message });
    }
    if (interaction.commandName === 'warn') {
        if (interaction.channel.id !== process.env.ASSISTANTS_CHANNEL_ID) {
            await interaction.reply({ content: 'You can only use this command in the Assistants chat.', flags: 64 });
            return;
        }
        const user = interaction.options.getUser('user');
        const warnType = interaction.options.getString('type');
        const lang = interaction.options.getString('lang');
        const reasonObj = warnings[warnType];
        if (!reasonObj) {
            await interaction.reply({ content: 'Unknown warning type.', flags: 64 });
            return;
        }
        let reason = reasonObj[lang] ? reasonObj[lang] : reasonObj['en'];
        reason = reason.replace('${warneduser}', `<@${user.id}>`);
        const mineSupportChannel = await client.channels.fetch(process.env.MINE_SUPPORT_CHANNEL_ID);
        await mineSupportChannel.send({ content: reason });
        await interaction.reply({ content: `<@${user.id}> has been warned successfully.` });
        const now = Date.now();
        let db = { warnings: [] };
        try {
            db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
        } catch {}
        db.warnings.push({
            userId: user.id,
            warnedBy: interaction.user.id,
            type: warnType,
            lang,
            reason,
            timestamp: now
        });
        fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
    }
    if (interaction.commandName === 'clearwarns') {
        const user = interaction.options.getUser('user');
        let db = { warnings: [] };
        try {
            db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
        } catch {}
        const before = db.warnings.length;
        db.warnings = db.warnings.filter(w => w.userId !== user.id);
        fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
        const removed = before - db.warnings.length;
        await interaction.reply({ content: `Cleared ${removed} warning(s) for <@${user.id}>.`, flags: 64 });
    }
if (interaction.commandName === 'unblock') {
    const user = interaction.options.getUser('user');
    const blockedRoleId = '1403030279425364110';
    try {
        const member = await interaction.guild.members.fetch(user.id);
        if (!member.roles.cache.has(blockedRoleId)) {
            await interaction.reply({ content: `<@${user.id}> is not blocked.`, flags: 64 });
            return;
        }
        await member.roles.remove(blockedRoleId);
        await interaction.reply({ content: `<@${user.id}> has been unblocked successfully ✅.`, flags: 64 });
    } catch (err) {
        console.error('Failed to remove blocked role:', err);
        await interaction.reply({ content: 'Failed to unblock the user. Make sure I have the right permissions ❌.', flags: 64 });
    }
}
    if (interaction.commandName === 'info') {
        const user = interaction.options.getUser('user');
        let db = { warnings: [] };
        try {
            db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
        } catch (err) {
            console.error('Failed to read warning database:', err);
        }
        const since = Date.now() - 24 * 60 * 60 * 1000;
        const records = db.warnings.filter(w => w.userId === user.id && w.timestamp >= since);
        const embed = new EmbedBuilder()
            .setTitle(`${user.tag} - Warnings in the past 24 hours`)
            .setColor(records.length === 0 ? 0x00ff00 : 0xff0000)
            .setFooter({
                text: `Requested by ${interaction.user.tag}`,
                iconURL: interaction.user.displayAvatarURL({ dynamic: true })
            })
            .setTimestamp();
        if (records.length === 0) {
            embed.setDescription('This user has no warnings in the past 24 hours.');
        } else {
            embed.setDescription(`${records.length} warning(s) in the past 24 hours:\n\n` +
                records.map((r, i) =>
                    `**#${i + 1}**\n` +
                    `• **Type:** ${r.type}\n` +
                    `• **Warned by:** <@${r.warnedBy}>\n` +
                    `• **Time:** <t:${Math.floor(r.timestamp / 1000)}:R>\n`
                ).join('\n'));
        }
        await interaction.reply({ embeds: [embed] });
    }
    if (interaction.commandName === 'block') {
        const user = interaction.options.getUser('user');
        let reason = interaction.options.getString('reason') || 'No reason provided.';
        const blockRequestChannelId = process.env.BLOCK_REQUEST_CHANNEL_ID;
        const blockRequestChannel = await client.channels.fetch(blockRequestChannelId);
        const embed = new EmbedBuilder()
            .setTitle('Block Request')
            .setColor(0xff0000)
            .addFields(
                { name: 'User', value: `<@${user.id}> (${user.tag})`, inline: false },
                { name: 'Requested by', value: `<@${interaction.user.id}> (${interaction.user.tag})`, inline: false },
                { name: 'Time', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false }
            )
            .setThumbnail(user.displayAvatarURL({ dynamic: true }))
            .setTimestamp();
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`block_approve_${user.id}`)
                .setLabel('Approve')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId(`block_deny_${user.id}`)
                .setLabel('Deny')
                .setStyle(ButtonStyle.Danger)
        );
        await blockRequestChannel.send({ embeds: [embed], components: [row] });
        await interaction.reply({ content: `Block request for <@${user.id}> has been sent for manager approval.`, flags: 64 });

        let db = { warnings: [], blocks: {} };
        try {
            db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
        } catch {}
        const unblockTime = Date.now() + 3 * 24 * 60 * 60 * 1000;
        db.blocks = db.blocks || {};
        db.blocks[user.id] = { unblockAt: unblockTime };
        fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
    }

function scheduleUnblock(userId, unblockAt) {
    const now = Date.now();
    const delay = unblockAt - now;
    if (delay <= 0) return;
    setTimeout(async () => {
        try {
            const guilds = client.guilds.cache;
            for (const guild of guilds.values()) {
                const member = await guild.members.fetch(userId);
                const blockedRoleId = '1403030279425364110';
                if (member.roles.cache.has(blockedRoleId)) {
                    await member.roles.remove(blockedRoleId);
                }
            }
            let db = { warnings: [], blocks: {} };
            try {
                db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
            } catch {}
            delete db.blocks[userId];
            fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
        } catch (err) {
            console.error('Failed to auto-unblock user:', err);
        }
    }, delay);
}

client.once('ready', () => {
    let db = { warnings: [], blocks: {} };
    try {
        db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    } catch {}
    if (db.blocks) {
        for (const [userId, blockInfo] of Object.entries(db.blocks)) {
            scheduleUnblock(userId, blockInfo.unblockAt);
        }
    }
});
    }
);

client.login(process.env.DISCORD_TOKEN);
