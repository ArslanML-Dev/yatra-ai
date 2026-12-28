// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

export const isAndroidAgent = (agent: string) => /Android/i.test(agent);
export const isPhoneAgent = (agent: string) => /Android|iPhone|iPad|iPod/i.test(agent);
