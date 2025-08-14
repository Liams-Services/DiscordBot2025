const dotenv = require('dotenv');
const { Client, Events, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require('discord.js');

dotenv.config();

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// Slash Commands definieren
const slashCommands = [
	new SlashCommandBuilder()
		.setName('ping')
		.setDescription('Antwortet mit Pong!'),
	new SlashCommandBuilder()
		.setName('hello')
		.setDescription('Grüßt einen Nutzer')
		.addUserOption(option =>
			option
				.setName('user')
				.setDescription('Der Nutzer, den du grüßen möchtest')
				.setRequired(true),
		),
	new SlashCommandBuilder()
		.setName('echo')
		.setDescription('Wiederholt deine Nachricht')
		.addStringOption(option =>
			option
				.setName('text')
				.setDescription('Die Nachricht, die wiederholt werden soll')
				.setRequired(true),
		),
	new SlashCommandBuilder()
		.setName('roll')
		.setDescription('Würfelt eine Zahl')
		.addIntegerOption(option =>
			option
				.setName('sides')
				.setDescription('Anzahl der Seiten (Standard 6)')
				.setRequired(false)
				.setMinValue(2)
				.setMaxValue(1000),
		),
].map(c => c.toJSON());

// Commands bei Discord registrieren (Guild-spezifisch, wenn GUILD_ID gesetzt; sonst global)
async function registerSlashCommands() {
	const token = process.env.DISCORD_TOKEN;
	const clientId = process.env.DISCORD_CLIENT_ID;
	const guildId = process.env.DISCORD_GUILD_ID;

	if (!token || !clientId) {
		console.warn('DISCORD_TOKEN oder DISCORD_CLIENT_ID fehlen in der .env – Überspringe Command-Registrierung.');
		return;
	}

	const rest = new REST({ version: '10' }).setToken(token);

	try {
		const route = guildId
			? Routes.applicationGuildCommands(clientId, guildId)
			: Routes.applicationCommands(clientId);

		await rest.put(route, { body: slashCommands });
		console.log(`Slash Commands registriert (${guildId ? 'guild' : 'global'})`);
	} catch (err) {
		console.error('Fehler bei der Registrierung der Slash Commands:', err);
	}
}

// Interaktionen verarbeiten
client.on(Events.InteractionCreate, async interaction => {
	if (!interaction.isChatInputCommand()) return;

	try {
		switch (interaction.commandName) {
			case 'ping':
				await interaction.reply('Pong!');
				break;
			case 'hello': {
				const user = interaction.options.getUser('user', true);
				await interaction.reply(`Hallo, ${user}!`);
				break;
			}
			case 'echo': {
				const text = interaction.options.getString('text', true);
				await interaction.reply(text);
				break;
			}
			case 'roll': {
				const sides = interaction.options.getInteger('sides') ?? 6;
				const result = Math.floor(Math.random() * sides) + 1;
				await interaction.reply(`Du hast ${result} (1-${sides}) gewürfelt.`);
				break;
			}
			default:
				await interaction.reply({ content: 'Unbekannter Befehl.', ephemeral: true });
		}
	} catch (err) {
		console.error('Fehler beim Ausführen eines Slash Commands:', err);
		if (interaction.deferred || interaction.replied) {
			await interaction.followUp({ content: 'Es ist ein Fehler aufgetreten.', ephemeral: true });
		} else {
			await interaction.reply({ content: 'Es ist ein Fehler aufgetreten.', ephemeral: true });
		}
	}
});

client.once(Events.ClientReady, readyClient => {
	console.log(`Ready! Logged in as ${readyClient.user.tag}`);
});

// Commands registrieren (vor dem Login, damit sie sofort verfügbar sind)
registerSlashCommands();

client.login(process.env.DISCORD_TOKEN);