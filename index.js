require('dotenv').config();

const fs = require('fs');

const {
    Client,
    GatewayIntentBits,
    SlashCommandBuilder,
    REST,
    Routes,
    PermissionFlagsBits,
    EmbedBuilder
} = require('discord.js');

// =========================
// ENV
// =========================
const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

// =========================
// CLIENT
// =========================
const client = new Client({
    intents: [GatewayIntentBits.Guilds]
});

// =========================
// DATABASE
// =========================
const DATABASE_FILE = 'codes.json';

let codes = {};

// =========================
// LOAD DATABASE
// =========================
if (fs.existsSync(DATABASE_FILE)) {

    try {

        const data =
        fs.readFileSync(DATABASE_FILE, 'utf8');

        codes = data ? JSON.parse(data) : {};

    } catch (err) {

        console.log("❌ Lỗi đọc codes.json");

        codes = {};

    }

}

// =========================
// SAVE DATABASE
// =========================
function saveCodes() {

    try {

        fs.writeFileSync(
            DATABASE_FILE,
            JSON.stringify(codes, null, 2),
            'utf8'
        );

    } catch (err) {

        console.log("❌ Không thể lưu codes.json");

        console.error(err);

    }

}

// =========================
// ONLINE
// =========================
client.once('ready', () => {

    console.log(`✅ Bot online: ${client.user.tag}`);

});

// =========================
// COMMANDS
// =========================
const commands = [

    // =========================
    // REDEEM
    // =========================
    new SlashCommandBuilder()
        .setName('redeem')
        .setDescription('Nhập code nhận quà')
        .addStringOption(option =>
            option
                .setName('code')
                .setDescription('Mã code')
                .setRequired(true)
        ),

    // =========================
    // CREATE CODE
    // =========================
    new SlashCommandBuilder()
        .setName('createcode')
        .setDescription('Tạo code mới')
        .addStringOption(option =>
            option
                .setName('code')
                .setDescription('Tên code')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('reward')
                .setDescription('Phần thưởng')
                .setRequired(true)
        )
        .setDefaultMemberPermissions(
            PermissionFlagsBits.Administrator
        ),

    // =========================
    // ANNOUNCE
    // =========================
    new SlashCommandBuilder()
        .setName('announce')
        .setDescription('Gửi thông báo')
        .addStringOption(option =>
            option
                .setName('message')
                .setDescription('Nội dung thông báo')
                .setRequired(true)
        )
        .setDefaultMemberPermissions(
            PermissionFlagsBits.Administrator
        )

].map(command => command.toJSON());

// =========================
// REGISTER COMMANDS
// =========================
const rest = new REST({
    version: '10'
}).setToken(TOKEN);

(async () => {

    try {

        await rest.put(
            Routes.applicationGuildCommands(
                CLIENT_ID,
                GUILD_ID
            ),
            {
                body: commands
            }
        );

        console.log("✅ Slash commands đã tạo");

    } catch (error) {

        console.error(error);

    }

})();

// =========================
// INTERACTION
// =========================
client.on('interactionCreate', async interaction => {

    try {

        if (!interaction.isChatInputCommand()) return;

        // =========================================
        // REDEEM
        // =========================================
        if (interaction.commandName === 'redeem') {

            await interaction.deferReply({
                ephemeral: true
            });

            const code =
            interaction.options.getString('code');

            // Không tồn tại
            if (!codes[code]) {

                return interaction.editReply({
                    content:
                    '❌ Code không tồn tại'
                });

            }

            // Đã dùng
            if (codes[code].used === true) {

                return interaction.editReply({
                    content:
                    '⚠️ Code đã được sử dụng'
                });

            }

            // Đánh dấu
            codes[code].used = true;

            saveCodes();

            // Embed
            const embed =
            new EmbedBuilder()

                .setTitle('🎉 REDEEM THÀNH CÔNG')

                .setDescription(
                    `🏆 Reward:\n${codes[code].reward}`
                )

                .setColor(0x57F287)

                .setFooter({
                    text:
                    `Redeem bởi ${interaction.user.username}`
                })

                .setTimestamp();

            return interaction.editReply({
                embeds: [embed]
            });

        }

        // =========================================
        // CREATECODE
        // =========================================
        if (interaction.commandName === 'createcode') {

            await interaction.deferReply({
                ephemeral: true
            });

            const code =
            interaction.options.getString('code');

            const reward =
            interaction.options.getString('reward');

            // Đã tồn tại
            if (codes[code]) {

                return interaction.editReply({
                    content:
                    '⚠️ Code đã tồn tại'
                });

            }

            // Tạo code
            codes[code] = {
                reward: reward,
                used: false
            };

            saveCodes();

            // Embed
            const embed =
            new EmbedBuilder()

                .setTitle('✅ TẠO CODE THÀNH CÔNG')

                .addFields(
                    {
                        name: '🎁 Code',
                        value: code
                    },
                    {
                        name: '🏆 Reward',
                        value: reward
                    }
                )

                .setColor(0x5865F2)

                .setTimestamp();

            return interaction.editReply({
                embeds: [embed]
            });

        }

        // =========================================
        // ANNOUNCE
        // =========================================
        if (interaction.commandName === 'announce') {

            await interaction.deferReply({
                ephemeral: true
            });

            const message =
            interaction.options.getString('message');

            const embed =
            new EmbedBuilder()

                .setTitle('📢 THÔNG BÁO')

                .setDescription(message)

                .setColor(0x5865F2)

                .setFooter({
                    text:
                    `Thông báo bởi ${interaction.user.username}`
                })

                .setTimestamp();

            await interaction.channel.send({
                embeds: [embed]
            });

            return interaction.editReply({
                content:
                '✅ Đã gửi thông báo'
            });

        }

    } catch (error) {

        console.error(error);

        try {

            if (interaction.deferred) {

                await interaction.editReply({
                    content:
                    '❌ Bot gặp lỗi'
                });

            } else {

                await interaction.reply({
                    content:
                    '❌ Bot gặp lỗi',
                    ephemeral: true
                });

            }

        } catch {}

    }

});

// =========================
// LOGIN
// =========================
client.login(TOKEN);