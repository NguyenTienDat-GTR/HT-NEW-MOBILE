import { participationDetail } from './participation-common';

describe('chi tiết hồ sơ tham dự', () => {
  it('hiển thị lịch sử cấp bậc và năm đạt được do API chi tiết trả về', () => {
    const sections = participationDetail({
      leaderFullName: 'Nguyễn Văn A',
      leaderBirthDate: '1990-05-20',
      leaderLevelHistory: [{ level: 'CAP_1', year: 2020 }, { level: 'CAP_2', year: null }],
    });
    const birthDate = sections[0]?.fields.find((field) => field.label === 'Ngày sinh');
    const history = sections[0]?.fields.find((field) => field.label === 'Lịch sử cấp bậc');
    expect(birthDate?.value).toBe('20/05/1990');
    expect(history?.value).toContain('2020');
    expect(history?.value).toContain('CAP_2');
  });
});
