// Independent literal oracle: INF01/R5 source-required correction after review A.
// Frozen 6.4 C01-6 sends the previous finished text while editing remains open;
// only privacySharesBody changes. The other 17 cells and CONTACT-1 stay frozen.
// Never derive expected prose from production cells or hosting output. CONTACT-1 diagnostics stay symbolic.
import fixture from "./privacy-contact.fixture.json" with { type: "json" };

export const CONTACT = fixture.contact;
export const ABOUT =
	"No account, tracking or telemetry. Your local record is encrypted. Backups and exports you choose are plain JSON files; shares and feedback use your device's apps.";
export const PRIVACY_LINK = "Privacy policy →";
export const POLICY = [
	["privacyPolicyTitle", "Privacy policy"],
	[
		"privacyPolicyIntro",
		"The Forgetful Drinker is an offline tasting journal. This policy describes the Android app. There is no account system, advertising, analytics, tracking or telemetry. You can use the journal and read this policy offline.",
	],
	["privacyLocalHeading", "Your local record"],
	[
		"privacyLocalBody",
		"Your entries, unfinished draft and app settings are stored in an encrypted database on your device. A randomly generated key is kept separately in the device's secure storage. The app does not put that key into journal backups or exports. If the local database or key becomes unavailable, you need a usable journal backup to restore your record.",
	],
	["privacyFilesHeading", "Backups and full exports"],
	[
		"privacyFilesBody",
		"Backups in a folder you choose and full JSON exports are plain text, not encrypted by the app. They can contain your entry names, spirit details, flavors, verdicts, intensity choices, notes, prices paid, logged and activity timestamps, export time and record-owned settings. They do not contain your unfinished draft or device encryption key. Anyone with access to a copy can read it. A folder or destination you choose may be managed or synced by another provider.",
	],
	["privacySharesHeading", "Text shares and previews"],
	[
		"privacySharesBody",
		"Built-in text shares use selected entry details, not the full record. Tell a friend can include the spirit category, verdict, bottle identity, flavors and intensity descriptions; an unnamed entry can include its logged date. Ask AI to find similar can include the spirit type, category, verdict, flavors and, for a named entry, identity and intensity descriptions. Ask AI to buy uses bottle identity and category. Built-in text shares never include your notes or price paid. You can edit the preview and add your own content. Finish editing by tapping Edit again before sharing. Your finished edits are handed to your device's share sheet. If you share while editing is still open, the share sheet receives the previous text, without your unfinished changes.",
	],
	["privacyRecipientsHeading", "Other apps and providers"],
	[
		"privacyRecipientsBody",
		"You choose whether and where to share or export. The app does not contact an AI service directly; its AI options prepare text for you to share. The app or service you choose, including an AI or mail provider, handles the content under its own policies and may retain it. The journal cannot control or delete those copies.",
	],
	["privacyCacheHeading", "Temporary files"],
	[
		"privacyCacheBody",
		"Restoring uses an app-cache copy of the file you select. The app attempts to delete that exact copy after reading and validation, including when the backup is rejected. Export uses a temporary JSON file and attempts to remove it after the share sheet settles, including after a partial write fails. Cleanup can fail or be interrupted, and a failed system copy may leave a temporary file whose location the app did not receive. Plaintext cache files may therefore remain. These cleanup attempts do not delete your selected original, chosen destination or recipient copies.",
	],
	["privacyRetentionHeading", "Keeping and deleting your record"],
	[
		"privacyRetentionBody",
		"Entries stay in your local record until you delete that pour, replace the record by restoring a backup or remove app-local data. A confirmed restore replaces all current entries and discards the unfinished draft. Restoring an older backup can bring back entries that are no longer in your current record. Backup files, exports and copies held by other people or providers remain separate; manage those copies yourself.",
	],
	[
		"privacyRemovalBody",
		"Use Android's app-storage controls or uninstall the app to remove app-local data. Delete on an entry's detail screen removes that pour from your local record. This does not remove backup files, exports, shared messages, emails or copies held by other people or providers. Local deletion is not a guarantee of forensic erasure. The app has no account or remote deletion service.",
	],
	["privacyFeedbackHeading", "Feedback and contact"],
	[
		"privacyFeedbackBody",
		"Feedback is optional. Send feedback opens your mail app with only the recipient filled in. The app does not attach your record or draft, prefill message text or send mail automatically. If you send a message, your mail service and the recipient receive its content and information your mail service supplies, such as your sender address. If no composer opens, use your own mail app to write to the address below. Include only what you choose to share.",
	],
	["privacyContactAddress", CONTACT],
] as const;
export const POLICY_KEYS = POLICY.map(([key]) => key);
export const POLICY_TEXT = POLICY.map(([, value]) => value);

// SHA256 of EVERY unchanged assigned-source string cell, including its key.
// R5-P14 re-pin after the main merge added exactly seven approved cells (220 -> 227):
// entryDetailDeleteLabel, entryDetailDeleteIcon, entryDeleteConfirmTitle,
// entryDeleteKeepAction, entryDeleteConfirmAction, errorEntryWriteDelete,
// errorEntryWriteDeleteAction. Approved by the 2026-11-06 delete-logged-pour
// contract and byte-pinned as CPIN-delete-pour in strings/content.test.ts.
// Zero removals, zero value changes; all 220 pre-existing cells stay byte-identical.
export const UNCHANGED_COPY_COUNT = 227;
export const UNCHANGED_COPY_SHA256 =
	"3da5f9432c12ad86b8a4c82379cb3664539f1567b4c2faf4f753c6d197e168cc";
