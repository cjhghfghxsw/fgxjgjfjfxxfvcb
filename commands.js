import 'dotenv/config';
import { REST, Routes, SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

const commands = [
    new SlashCommandBuilder()
        .setName('mention')
        .setDescription('Request help from assistants'),
    new SlashCommandBuilder()
        .setName('tag')
        .setDescription('sends a shortended messages')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addStringOption(option =>
            option.setName('value')
                .setDescription('The message you want to send.')
                .setRequired(true)
                .addChoices(
                    { name: 'Website', value: 'website' },
                    { name: 'Vote', value: 'vote' },
                    { name: 'User Settings', value: 'settings' },
                    { name: 'Report', value: 'report' },
                    { name: 'Appeal', value: 'appeal' },
                    { name: 'Store', value: 'store' },
                    { name: 'Suggestions', value: 'suggestions' },
                    { name: 'Rules', value: 'rules' },
                    { name: 'Server IP', value: 'ip' }
                ))
        .addStringOption(option =>
            option.setName('lang')
                .setDescription('Select language')
                .setRequired(true)
                .addChoices(
                    { name: 'English', value: 'en' },
                    { name: 'Arabic', value: 'ar' }
                )),
    new SlashCommandBuilder()
        .setName('warn')
        .setDescription('Warns a user in the server.')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to warn.')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('lang')
                .setDescription('Select language')
                .setRequired(true)
                .addChoices(
                    { name: 'English', value: 'en' },
                    { name: 'Arabic', value: 'ar' }
                ))
        .addStringOption(option =>
            option.setName('type')
                .setDescription('Type of warning.')
                .setRequired(true)
                .addChoices(
                    { name: 'Disrespect - تقليل احترام', value: 'disrespect' },
                    { name: 'Advertising - النشر', value: 'advertising' },
                    { name: 'Mine Support - دعم ماين', value: 'minesupport' },
                    { name: 'Sending Commands - ارسال اوامر', value: 'sendingcommands' },
                    { name: 'Staff Only - للادارة فقط', value: 'staffonly' },
                    { name: 'Reapating Questions - تكرار الاسئلة', value: 'reapatingquestions' },
                    { name: 'Mocking - سخرية', value: 'mocking' }
                )),
    new SlashCommandBuilder()
        .setName('info')
        .setDescription('Show user warning records for the past 24 hours')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to check')
                .setRequired(true)),
    new SlashCommandBuilder()
        .setName('block')
        .setDescription('blocks someone')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addUserOption(option =>
            option.setName('user')
                .setDescription('select the user')
                .setRequired(true)),
    new SlashCommandBuilder()
        .setName('removewarn')
        .setDescription('Remove a specific warning from a user by warn ID')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user whose warning you want to remove')
                .setRequired(true))
        .addIntegerOption(option =>
            option.setName('warnid')
                .setDescription('The warning number to remove (see /info)')
                .setRequired(true)),
    new SlashCommandBuilder()
        .setName('unblock')
        .setDescription('Unblocks a user (removes the blocked role)')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to unblock')
                .setRequired(true))
].map(command => command.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log('Started refreshing application (/) commands.');

        await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
            { body: commands },
        );

        console.log('Successfully reloaded application (/) commands.');
    } catch (error) {
        console.error(error);
    }
})();
