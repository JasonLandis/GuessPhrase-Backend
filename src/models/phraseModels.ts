export type TPhrase = {
	phrase_id: number;
	phrase: string;
	hint: string;
};

export type TGlobalPhrase = TPhrase & {
	date: string;
};
