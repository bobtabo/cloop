/** ジョブの状態の問い合わせの入力。 */
export class JobDetailDto {
  constructor(
    readonly userId: number,
    readonly jobId: string,
  ) {}
}
