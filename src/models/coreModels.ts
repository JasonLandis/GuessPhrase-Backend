export class GuessPhraseError extends Error {
	status: number;

	constructor(message: string, status: number) {
		super(message);
		this.status = status;
		this.name = 'GuessPhraseError';
	}
}
