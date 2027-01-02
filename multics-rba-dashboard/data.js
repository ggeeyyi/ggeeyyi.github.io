/* Multics · 离线实测快照。Stage C 的预设方案和实测读数分别记录。 */
window.MULTICS_DATA = {
  "meta": {
    "project": "Multics_extension",
    "title": "Multics 深度交互解读",
    "subtitle": "H20-3e 实测 · Stage A / B / C (5/5 审计 PASS)",
    "sealed_head": "7a8878bda07d90bb0dfd29827df5d41d0b0c3dac",
    "sealed_head_short": "7a8878b",
    "stage_a_runtime_base": "bd76f6b35b2315ad00b61e7fe75a1ebf3b168885",
    "stage_a_runtime_short": "bd76f6b",
    "repo_remote": "Private Multics_extension Repository",
    "hardware": "NVIDIA H20-3e (141 GiB HBM3e, 148 TFLOPS BF16 Tensor Core, PyTorch 2.8.0+cu128, Triton 3.4.0)",
    "generated_date": "2027-01-03",
    "cluster_active_pods": 0,
    "sealed_files_count": 1306,
    "modules_count": 4,
    "ue5_locks_pass": "54/54",
    "eval_backend_pass": "79/79",
    "cpu_gloo_tests_pass": "357/357",
    "gpu_stage_a_workers_pass": "7/7"
  },
  "overview": {
    "hero_kpis": [
      {
        "id": "p4_speedup",
        "category": "stage_a",
        "label": "四人训练加速 · P4-w21",
        "value": "1.370× / 1.465×",
        "sub": "无损 18.33 s / 全栈 17.15 s，基线 25.11 s",
        "detail": "8× H20-3e，30 层模型。A-B-A 漂移 0.013%。开启可选的 2B 后，峰值分配显存从 122.38 降至 109.65 GiB。",
        "accent": "cyan",
        "badge": "Stage A"
      },
      {
        "id": "p10_speedup",
        "category": "stage_a",
        "label": "十人训练加速 · P10-w21",
        "value": "1.238× / 1.368×",
        "sub": "无损 53.61 s / 全栈 48.53 s，低显存档 c30/s0 为 30.69 GiB",
        "detail": "基线 66.39 s。最快无损档为 c26/s22，最快全栈档为 c22/s22。另选 c30/s0 低显存档，分配显存从 80.67 降至 30.69 GiB。A-B-A 漂移 0.638%。",
        "accent": "indigo",
        "badge": "Stage A"
      },
      {
        "id": "infer_speedup",
        "category": "stage_a",
        "label": "推理与蒸馏加速",
        "value": "1.76× / 1.505×",
        "sub": "50 步 N0 省 9.71 GiB，C3 在 8 卡 DDP 复现蒸馏加速 1.4785×",
        "detail": "Tier B2 在 first100 上生成 400 段视频，7 项冻结评测通过。N1 合批解码加速 1.78×。Tier B3 单卡蒸馏周期从 277.1 s 降至 184.0 s。",
        "accent": "emerald",
        "badge": "Tier B2/B3"
      },
      {
        "id": "val90r_ruler",
        "category": "stage_b",
        "label": "无泄漏 val90r 官方基线",
        "value": "16.289 dB / 41.5%",
        "sub": "400 视频 / 81 场，GeoKPM 36.73%，SfM 41.5%，RotErr 5.928 rad (42f sum)",
        "detail": "5 张地图，90 回合。两项主读数依次为 PSNR 和 SfM 有效率。旧集 first100 的相机重跑验收为 R_FAIL。",
        "accent": "teal",
        "badge": "Stage B+C1"
      },
      {
        "id": "ue5_sampson",
        "category": "stage_b",
        "label": "UE5 对极误差降幅",
        "value": "29.6×",
        "sub": "15.47 → 0.523 px，C4A 再次验证真值 GeoKPM 90.45% @57.62°",
        "detail": "镜头校准后，真值视频的 GeoKPM 按视角对平均提高 27.38 个百分点。两款模型的比较还受到训练量与时间窗的影响。",
        "accent": "rose",
        "badge": "Track 3C"
      },
      {
        "id": "fp32_decision",
        "category": "stage_c",
        "label": "FP32 RoPE 适配判定",
        "value": "ship_fp32 = False",
        "sub": "训练 1.0726× / -12.52 GiB，first100 -2.42 pp，保留 WAN_FP32_ROPE=0",
        "detail": "val16 的 C2 对比区间跨零。first100 按回合平均为 -2.4206 pp，低于 -1.19 pp 的上线门槛。",
        "accent": "rose",
        "badge": "Track C2"
      },
      {
        "id": "few_step",
        "category": "stage_c",
        "label": "4 步少步蒸馏前沿",
        "value": "9.90× – 19.80×",
        "sub": "DMD2 训练 8 步，H1–H3 全通（p_Holm=3e-6），缩小 62.91% 的 LPIPS 差距",
        "detail": "单卡生成对比 50 步 G1 / 冷首块 G5，不含 VAE。相对 G1 的非劣检验 H4 未定，G5 参考路径未通过验证。",
        "accent": "green",
        "badge": "Track C3"
      },
      {
        "id": "warm_gate",
        "category": "stage_c",
        "label": "暖启动 HierDeltaMem 门控",
        "value": "18/18 γ 解冻",
        "sub": "冷启动冻结解除，12/12 读出仍低于噪声底。按预案停机省约 3 h",
        "detail": "第 20 步降学习率重试仍未激活。没有运行第二段闭环评测，不能判定长程记忆是否有效。",
        "accent": "amber",
        "badge": "Track C4A"
      },
      {
        "id": "p10_adaptation",
        "category": "stage_c",
        "label": "十人共现适应 · OpenCS2 P10",
        "value": "DOSE_LIMITED",
        "sub": "主终点未见改善（p_Holm=1.0）。教师强制探针在 8/8 场、14/14 块胜过 p4_control",
        "detail": "64 步内，给定真实历史的误差持续下降。模型自行生成视频时，两项几何指标均未过线，LPIPS 也超出护栏。",
        "accent": "violet",
        "badge": "Track C4B"
      }
    ],
    "timeline": [
      {
        "stage": "Stage 1 (N0)",
        "commit": "b4ce86c",
        "category": "stage_a",
        "title": "先保证关闭开关时结果如初",
        "highlights": "加速按需开启。修复干净上下文与玩家位置编码，加入层次增量记忆原型。",
        "status": "sealed"
      },
      {
        "stage": "Tier B (B1/B2/B3)",
        "commit": "386d2e6",
        "category": "stage_a",
        "title": "训练、推理和蒸馏分别提速",
        "highlights": "训练 1.107×，掩码构建 74×，推理 1.76×，蒸馏 1.505×。151/151 项 GPU 回归测试通过。",
        "status": "sealed"
      },
      {
        "stage": "Stage A (2A+2B+2C)",
        "commit": "7a8878b",
        "category": "stage_a",
        "title": "八卡分担长序列计算",
        "highlights": "分片与稀疏算子让四人、十人训练分别加速 1.370× 和 1.238×。可选 2B 另有精度风险。",
        "status": "sealed"
      },
      {
        "stage": "Stage B (3A/3B/3C)",
        "commit": "RO @ 7a8878b",
        "category": "stage_b",
        "title": "先校准评测，再看生成质量",
        "highlights": "3A 冻结 val90r。3B 仅有一场独立比赛，结论为 INCONCLUSIVE_OR_OTHER_MECHANISM。3C 修正镜头标定，验收为 partial。",
        "status": "verified"
      },
      {
        "stage": "Stage C (C1–C4B)",
        "commit": "RO @ 7a8878b",
        "category": "stage_c",
        "title": "五项因果实测完成并审计通过",
        "highlights": "Stage C 5/5 已实测完成并经 Codex 6.3 Ultra 逐数审计 PASS：C1 val90r 官方基线与 R_FAIL、C2 ship_fp32=False、C3 8卡 1.4785× 与 4步 9.90×–19.80×、C4A 18/18 γ 解冻但门控停机、C4B 确认无效应但发现剂量受限 10P 信号。",
        "status": "verified"
      }
    ],
    "summary_items": [
      {
        "id": "s1",
        "stage": "Stage A",
        "track": "2A+2C",
        "title": "P4-w21 无损训练",
        "metric": "1.370× (18.33s)",
        "verdict": "PASS",
        "note": "SP=4, c0s0, 122.4 GiB, Loss0 1.379550 vs 1.379563"
      },
      {
        "id": "s2",
        "stage": "Stage A",
        "track": "2A+2B+2C",
        "title": "P4-w21 全栈 (+FP32 RoPE)",
        "metric": "1.465× (17.15s)",
        "verdict": "PASS (N2)",
        "note": "109.65 GiB，比 2A+2C 省 12.73 GiB。C2 确认 2B 继续默认关闭。"
      },
      {
        "id": "s3",
        "stage": "Stage A",
        "track": "2A+2C / +2B",
        "title": "P10-w21 多档加速与显存压缩",
        "metric": "1.238× / 1.368×",
        "verdict": "PASS",
        "note": "c30/s0 从 80.67 降至 30.69 GiB。全栈 c22/s22 每步 48.53 s。"
      },
      {
        "id": "s4",
        "stage": "Stage A",
        "track": "2C Kernel",
        "title": "64×64 Triton 块稀疏 FA2 Roofline",
        "metric": "134–138 / 148 TFLOPS",
        "verdict": "PASS",
        "note": "达到 H20-3e 峰值的 91–93%。P10-w21 比基线 Flex 快 2.29×。"
      },
      {
        "id": "s5",
        "stage": "Stage A",
        "track": "Tier B2",
        "title": "50步推理 paged_plan + 批 CFG",
        "metric": "1.76× N0 / 1.78× N1",
        "verdict": "PASS",
        "note": "N0 分配显存 50.03 GiB，节省 9.71 GiB。400 段视频通过冻结评测。"
      },
      {
        "id": "s6",
        "stage": "Stage A",
        "track": "Track 2B",
        "title": "零样本开启 FP32 RoPE 的几何告警",
        "metric": "GeoKPM -2.38 pp",
        "verdict": "CAND_TOL_WARN",
        "note": "54.174% → 51.796%，保留 WAN_FP32_ROPE=0。C2 未支持融合舍入假说。"
      },
      {
        "id": "s7",
        "stage": "Stage A",
        "track": "Tier B3",
        "title": "Self-Forcing 蒸馏加速 + CPU 快照",
        "metric": "1.505× / -41.9% VRAM",
        "verdict": "PASS",
        "note": "C1 从 277.1 降至 184.0 s。C2 用时 185.6 s，分配 35.69 GiB。Gate 3 偏差 0.066σ。"
      },
      {
        "id": "s8",
        "stage": "Stage B",
        "track": "Track 3A",
        "title": "173 CSV 泄漏审计与 val90r 冻结",
        "metric": "90 回合 / 81 场独立对局",
        "verdict": "PASS",
        "note": "first100 与训练集共享对局 2391949。跨卡复测子集中 1.04B 个 RGB 像素 100% bit_exact。"
      },
      {
        "id": "s9",
        "stage": "Stage B",
        "track": "Track 3B",
        "title": "动态遮挡门控与四人转十人诊断",
        "metric": "V25 0.7923 / 仅位姿 0.8030",
        "verdict": "INCONCLUSIVE_OR_OTHER_MECHANISM",
        "note": "2391951，de_ancient，n=1，Holm p=1.0。v47 已采样全部 10 个顶点，局内结果仅供探索。"
      },
      {
        "id": "s10",
        "stage": "Stage B",
        "track": "Track 3C",
        "title": "UE5 双视场角校准与 N4 长程实验",
        "metric": "Sampson 误差降至 1/29.6",
        "verdict": "partial",
        "note": "真值 GeoKPM 提高 27.38 pp。Batch-2 校准失败，N4 仅有一场独立对局，18/18 个 γ 停在 -4.000。"
      },
      {
        "id": "s11",
        "stage": "Stage C",
        "track": "C1",
        "title": "无泄漏基线与旧集相机验收",
        "metric": "PSNR 16.289 dB · GeoKPM 36.73% · SfM 41.5%",
        "verdict": "val90r 基线 / R_FAIL",
        "note": "400 视频 / 81 场。first100 双跑 TransErr 3.10% > 3.00%，泄漏侧仅一场，归因未定。"
      },
      {
        "id": "s12",
        "stage": "Stage C",
        "track": "C2",
        "title": "FP32 RoPE 适配微调",
        "metric": "训练 1.0726× · -12.52 GiB · first100 -2.4206 pp",
        "verdict": "ship_fp32=False",
        "note": "val16 +5.047 pp，p=0.1381，检验力不足。旧集未达 -1.19 pp，默认 WAN_FP32_ROPE=0。"
      },
      {
        "id": "s13",
        "stage": "Stage C",
        "track": "C3",
        "title": "少步蒸馏与单卡生成",
        "metric": "8 卡 1.4785× · 4 步 9.90×–19.80× · LPIPS 差距缩小 62.91%",
        "verdict": "H1–H3 PASS / degraded",
        "note": "同为 4 步时改善显著。教师对齐仅 12 场，H4 未定，H5 参考路径未验证。S8-RN 仅供探索。"
      },
      {
        "id": "s14",
        "stage": "Stage C",
        "track": "C4A",
        "title": "HierDeltaMem 暖启动",
        "metric": "18/18 γ 解冻 · 12/12 读出低于 0.2680",
        "verdict": "under_activated",
        "note": "第 20 步重试后停机，未测 R=2 闭环。参数移动不能证明长程记忆有效。"
      },
      {
        "id": "s15",
        "stage": "Stage C",
        "track": "C4B",
        "title": "OpenCS2 十人共现适应",
        "metric": "SfM 30.00% · P3 10.37% · 两项 p_Holm=1.0",
        "verdict": "NO_EFFECT · DOSE_LIMITED",
        "note": "NO_EFFECT_OR_REGRESSION。LPIPS +0.01116 超线，教师强制探针 8/8 场优于四人对照。"
      }
    ]
  },
  "stage_a": {
    "p4_w21_aba": {
      "seq_len": 37632,
      "base_mean_ms": 25114.31,
      "a0_ms": 25116,
      "a1_ms": 25112.61,
      "drift_pct": 0.013,
      "arms": [
        {
          "id": "p4_base",
          "label": "ZeRO-1 基线 (c30/s0)",
          "tag": "Baseline",
          "dp": 8,
          "sp": 1,
          "fwd_ms": 5961.18,
          "bwd_ms": 19111.35,
          "opt_ms": 114.13,
          "total_ms": 25114.31,
          "speedup": 1,
          "alloc_gib": 55.84,
          "reserved_gib": 69.66,
          "loss0": 1.379563,
          "status": "PASS"
        },
        {
          "id": "p4_lossless",
          "label": "无损栈 2A+2C (SP=4, c0/s0)",
          "tag": "Lossless",
          "dp": 2,
          "sp": 4,
          "fwd_ms": 5907.79,
          "bwd_ms": 12326.7,
          "opt_ms": 95.65,
          "total_ms": 18329.06,
          "speedup": 1.37,
          "alloc_gib": 122.38,
          "reserved_gib": 126.77,
          "loss0": 1.37955,
          "status": "PASS"
        },
        {
          "id": "p4_full",
          "label": "全栈 2A+2B+2C (SP=4, c0/s0)",
          "tag": "Full Stack (+2B)",
          "dp": 2,
          "sp": 4,
          "fwd_ms": 5413.66,
          "bwd_ms": 11640.97,
          "opt_ms": 93.33,
          "total_ms": 17145.69,
          "speedup": 1.465,
          "alloc_gib": 109.65,
          "reserved_gib": 114.31,
          "loss0": 1.37953,
          "status": "PASS"
        }
      ],
      "vram_2b_saving_gib": 12.73,
      "a0_loss0": 1.379565,
      "a1_loss0": 1.379561
    },
    "p10_w21_aba": {
      "seq_len": 93492,
      "seq_pad": 93568,
      "base_mean_ms": 66385.9,
      "a0_ms": 66174.13,
      "a1_ms": 66597.66,
      "drift_pct": 0.638,
      "arms": [
        {
          "id": "p10_base",
          "label": "ZeRO-1 基线 (c30/s0)",
          "tag": "Baseline",
          "fwd_ms": 15880.59,
          "bwd_ms": 50489.16,
          "opt_ms": 114.43,
          "total_ms": 66385.9,
          "speedup": 1,
          "alloc_gib": 80.67,
          "reserved_gib": 96.82,
          "loss0": 1.380277,
          "status": "PASS"
        },
        {
          "id": "p10_b1a",
          "label": "无损 2A+2C (c30/s0 低显存)",
          "tag": "Lossless",
          "fwd_ms": 14316.95,
          "bwd_ms": 44323.17,
          "opt_ms": 96.81,
          "total_ms": 58745.5,
          "speedup": 1.13,
          "alloc_gib": 30.69,
          "reserved_gib": 33.33,
          "loss0": 1.380272,
          "status": "PASS"
        },
        {
          "id": "p10_b1b",
          "label": "无损 2A+2C (c22/s0 均衡)",
          "tag": "Lossless",
          "fwd_ms": 14331.1,
          "bwd_ms": 40598.05,
          "opt_ms": 93.2,
          "total_ms": 55023.57,
          "speedup": 1.206,
          "alloc_gib": 90.55,
          "reserved_gib": 94.15,
          "loss0": 1.380269,
          "status": "PASS"
        },
        {
          "id": "p10_b1c",
          "label": "无损 2A+2C (c26/s22 最快无损)",
          "tag": "Lossless",
          "fwd_ms": 14384.23,
          "bwd_ms": 39128.48,
          "opt_ms": 96.39,
          "total_ms": 53611.32,
          "speedup": 1.238,
          "alloc_gib": 100.45,
          "reserved_gib": 108.38,
          "loss0": 1.380253,
          "status": "PASS"
        },
        {
          "id": "p10_b2b",
          "label": "全栈 2A+2B+2C (c22/s0)",
          "tag": "Full Stack (+2B)",
          "fwd_ms": 13156.04,
          "bwd_ms": 38140.31,
          "opt_ms": 93.51,
          "total_ms": 51390.56,
          "speedup": 1.292,
          "alloc_gib": 82.1,
          "reserved_gib": 85.29,
          "loss0": 1.380266,
          "status": "PASS"
        },
        {
          "id": "p10_b2a",
          "label": "全栈 2A+2B+2C (c22/s22 最快全栈)",
          "tag": "Full Stack (+2B)",
          "fwd_ms": 13216.72,
          "bwd_ms": 35228.12,
          "opt_ms": 93.55,
          "total_ms": 48533.54,
          "speedup": 1.368,
          "alloc_gib": 115,
          "reserved_gib": 126.62,
          "loss0": 1.380272,
          "status": "PASS"
        }
      ],
      "oom_boundary": "p10_B2c_full_stack_sp4_c16s16 → OOM (>141 GiB H20-3e 显存墙)"
    },
    "infer_50step": {
      "configs": [
        {
          "id": "base_sdpa",
          "label": "原始 SDPA 基线",
          "dit_s": 1228.01,
          "vae_s": 42.73,
          "other_s": 49.32,
          "total_e2e_s": 1320.06,
          "causal_s": 1274.71,
          "speedup_e2e": 1,
          "peak_vram_gib": 59.74,
          "tier": "Baseline"
        },
        {
          "id": "tiera_sdpa",
          "label": "Stage 1 缓存 (SDPA N0)",
          "dit_s": 1131.52,
          "vae_s": 42.73,
          "other_s": 47.05,
          "total_e2e_s": 1221.3,
          "causal_s": 1178.15,
          "speedup_e2e": 1.08,
          "peak_vram_gib": 49.86,
          "tier": "N0 Bit-Exact"
        },
        {
          "id": "tierb_bcfg_sdpa",
          "label": "Tier B 批 CFG (SDPA N0)",
          "dit_s": 966.86,
          "vae_s": 42.86,
          "other_s": 46.85,
          "total_e2e_s": 1056.57,
          "causal_s": 1013.57,
          "speedup_e2e": 1.25,
          "peak_vram_gib": 49.93,
          "tier": "N0 Bit-Exact"
        },
        {
          "id": "tierb_n0",
          "label": "Tier B2 推荐 N0 (paged_plan + 异步保存)",
          "dit_s": 697.56,
          "vae_s": 42.94,
          "other_s": 3.94,
          "total_e2e_s": 744.44,
          "causal_s": 744.44,
          "speedup_e2e": 1.76,
          "peak_vram_gib": 50.03,
          "tier": "Tier B2 N0 (推荐)"
        },
        {
          "id": "tierb_n1",
          "label": "Tier B2 N1 (+批 VAE 解码, PSNR 58.7 dB)",
          "dit_s": 698.02,
          "vae_s": 37.39,
          "other_s": 2.33,
          "total_e2e_s": 737.74,
          "causal_s": 737.74,
          "speedup_e2e": 1.78,
          "peak_vram_gib": 57.92,
          "tier": "Tier B2 N1"
        }
      ],
      "eval_all_7metrics": [
        {
          "metric": "PSNR",
          "unit": "dB",
          "higher_better": true,
          "v47_ref": 18.0993,
          "tierb_opt": 18.0992,
          "t2b_fp32_rope": 18.0733,
          "delta_tierb": -0.0001,
          "delta_2b": -0.026,
          "atol": 0.005
        },
        {
          "metric": "SSIM",
          "unit": "",
          "higher_better": true,
          "v47_ref": 0.50045,
          "tierb_opt": 0.50044,
          "t2b_fp32_rope": 0.49902,
          "delta_tierb": -0.00001,
          "delta_2b": -0.00144,
          "atol": 0.00005
        },
        {
          "metric": "LPIPS",
          "unit": "",
          "higher_better": false,
          "v47_ref": 0.41844,
          "tierb_opt": 0.41847,
          "t2b_fp32_rope": 0.41879,
          "delta_tierb": 0.00003,
          "delta_2b": 0.00037,
          "atol": 0.00005
        },
        {
          "metric": "FID",
          "unit": "",
          "higher_better": false,
          "v47_ref": 26.394,
          "tierb_opt": 26.348,
          "t2b_fp32_rope": 26.521,
          "delta_tierb": -0.046,
          "delta_2b": 0.127,
          "atol": 0.005
        },
        {
          "metric": "FVD",
          "unit": "",
          "higher_better": false,
          "v47_ref": 162.321,
          "tierb_opt": 161.268,
          "t2b_fp32_rope": 162.972,
          "delta_tierb": -1.054,
          "delta_2b": 0.642,
          "atol": 0.05
        },
        {
          "metric": "GeoKPM",
          "unit": "%",
          "higher_better": true,
          "v47_ref": 54.179,
          "tierb_opt": 54.11,
          "t2b_fp32_rope": 51.796,
          "delta_tierb": -0.069,
          "delta_2b": -2.378,
          "atol": 0.005,
          "highlight": true,
          "reported_ref": 54.174,
          "actual": 54.179
        },
        {
          "metric": "ActionAcc",
          "unit": "%",
          "higher_better": true,
          "v47_ref": 94.175,
          "tierb_opt": 94.172,
          "t2b_fp32_rope": 94.1,
          "delta_tierb": -0.003,
          "delta_2b": -0.074,
          "atol": 0.005
        }
      ],
      "honest_2b_callout": "v47 零样本开启 WAN_FP32_ROPE=1，在 400 段视频上测得 GeoKPM 51.796%。报告参考值为 54.174%，实际复跑为 54.179%。相对参考值下降 2.38 个百分点，触发 CAND_TOL_WARN。保持默认 WAN_FP32_ROPE=0。"
    },
    "distill_b3": {
      "gate3_sigma": 0.066,
      "gpu_pytest": "54/54 PASS",
      "arms": [
        {
          "id": "A1_base",
          "label": "原始 Self-Forcing 基线",
          "cycle_s": 277.1,
          "critic_rollout_s": 141.8,
          "critic_score_s": 68.8,
          "student_s": 66.5,
          "speedup": 1,
          "alloc_gib": 61.43,
          "reserved_gib": 71.82
        },
        {
          "id": "C1_speed",
          "label": "Tier B3 极速档 (Speed)",
          "cycle_s": 184,
          "critic_rollout_s": 81.2,
          "critic_score_s": 59.2,
          "student_s": 43.7,
          "speedup": 1.505,
          "alloc_gib": 56.6,
          "reserved_gib": 61.2
        },
        {
          "id": "C2_lowvram",
          "label": "Tier B3 低显存档 (+CPU 快照)",
          "cycle_s": 185.6,
          "critic_rollout_s": 81.3,
          "critic_score_s": 59.2,
          "student_s": 45.1,
          "speedup": 1.492,
          "alloc_gib": 35.69,
          "reserved_gib": 51.58
        }
      ]
    },
    "roofline_2c": {
      "h20_peak_tflops": 148,
      "triton_achieved_min": 134,
      "triton_achieved_max": 138,
      "utilization_pct_min": 91,
      "utilization_pct_max": 93,
      "tile_size": "64×64",
      "kernel_comparison": [
        {
          "cfg": "P4-w7",
          "base_flex_ms": 115.78,
          "unit1d_flex_ms": 63.71,
          "triton_64_ms": 43.99,
          "speedup_vs_base": 2.63,
          "triton_tflops": 134.2
        },
        {
          "cfg": "P4-w21",
          "base_flex_ms": 162,
          "unit1d_flex_ms": 101.04,
          "triton_64_ms": 79,
          "speedup_vs_base": 2.05,
          "triton_tflops": 135.4
        },
        {
          "cfg": "P6-w7",
          "base_flex_ms": 185.16,
          "unit1d_flex_ms": 105.61,
          "triton_64_ms": 67,
          "speedup_vs_base": 2.76,
          "triton_tflops": 135.8
        },
        {
          "cfg": "P6-w21",
          "base_flex_ms": 262.04,
          "unit1d_flex_ms": 164.37,
          "triton_64_ms": 121.65,
          "speedup_vs_base": 2.15,
          "triton_tflops": 136.5
        },
        {
          "cfg": "P10-w7",
          "base_flex_ms": 370.02,
          "unit1d_flex_ms": 205.32,
          "triton_64_ms": 131.84,
          "speedup_vs_base": 2.81,
          "triton_tflops": 137.1
        },
        {
          "cfg": "P10-w21",
          "base_flex_ms": 516.81,
          "unit1d_flex_ms": 310.23,
          "triton_64_ms": 225.78,
          "speedup_vs_base": 2.29,
          "triton_tflops": 138
        }
      ],
      "action_cross_ms_30l": [
        {
          "cfg": "P4-w21",
          "sdpa_ms": 576,
          "flex_ms": 223,
          "triton_ms": 138
        },
        {
          "cfg": "P10-w21",
          "sdpa_ms": 1485,
          "flex_ms": 550,
          "triton_ms": 332
        }
      ]
    },
    "architecture_stack": [
      {
        "id": "tier_b_base",
        "layer": "Layer 0 · Tier B 底座 (Opt-In 无损)",
        "flags": "WAN_GPU_BLOCKMASK=1 · WAN_CACHE_ACTION_MASKS=1 · WAN_FAST_ACTION_ATTN=1 · WAN_COMPILE_BLOCK=1",
        "mechanism": "GPU 并行构建注意力掩码 BlockMask，提速 74×。缓存动作掩码，用 torch.compile 合并单块运算。异步保存 14.6 GiB 的权重，写盘提速 1.48×。",
        "impact": "P4 训练提速 10.7%，Gate 3 偏差 0.0109σ。",
        "color": "var(--muted)"
      },
      {
        "id": "track_2a",
        "layer": "Layer 1 · Track 2A · FSDP2 + Ulysses 序列并行 (SP=4)",
        "flags": "WAN_FSDP2=1 · WAN_ULYSSES_SP=4 · WAN_FSDP2_PARAM_DTYPE=fp32_master",
        "mechanism": "按序列切成四份。在注意力计算前，各卡通过 All-to-All 互换数据，让每张卡拿到四分之一的注意力头和每个头的完整序列，形状为 [B, H/4, S, D]。",
        "impact": "与 2C 组合后，P10-w21 在 c30/s0 下从 80.67 降至 30.69 GiB。P4-w21 可关闭重计算。",
        "color": "var(--blue)"
      },
      {
        "id": "track_2c",
        "layer": "Layer 2 · Track 2C · 64×64 Triton 块稀疏 FA2 (Post-All-to-All 4D BHSD)",
        "flags": "WAN_FAST_SPARSE_ATTN=1 · WAN_FAST_SPARSE_ATTN_BACKEND=triton",
        "mechanism": "Ulysses 交换数据后，Triton 直接在 4D BHSD 排布上完成 64×64 块稀疏注意力的前向与反向计算，减少 128×128 瓦片的边缘浪费，避开 PyTorch 2.8 FlexAttention 在 H20-3e 上的 CUDA 700 错误。",
        "impact": "注意力算子加速 2.05–2.81×，达到 134–138 / 148 TFLOPS。与 2A 组合，P4 和 P10 最快无损训练分别加速 1.370× 和 1.238×。",
        "color": "var(--green)"
      },
      {
        "id": "track_2b",
        "layer": "Layer 3 · Track 2B (可选 N2) · 融合 RMSNorm(3072) + FP32 RoPE",
        "flags": "WAN_FP32_ROPE=1 · WAN_FP32_ROPE_FUSE_NORM=1 (默认关闭)",
        "mechanism": "在同一 Triton 算子中对 Q、K 做均方根归一化和 FP32 旋转位置编码，省去 FP64 复数转换和中间张量写回。中间舍入也可能随之改变。",
        "impact": "P4 提速至 1.465×，较无损档少用 12.73 GiB。P10 最快全栈档为 1.368×。零样本 GeoKPM 下降 2.38 pp，CAND_TOL_WARN，默认 WAN_FP32_ROPE=0。",
        "color": "var(--amber)"
      }
    ],
    "env_presets": [
      {
        "id": "strict_lossless_train_p4",
        "name": "严格无损训练 · P4-w21 (1.370×)",
        "badge": "Lossless 2A+2C",
        "summary": "8× H20-3e · c0/s0 · 18,329.06 ms/步 · 分配 / 保留显存 122.38 / 126.77 GiB",
        "env": {
          "WAN_FSDP2": "1",
          "WAN_ULYSSES_SP": "4",
          "WAN_FAST_SPARSE_ATTN": "1",
          "WAN_FAST_SPARSE_ATTN_BACKEND": "triton",
          "WAN_COMPILE_BLOCK": "1",
          "WAN_CKPT_BLOCKS": "0",
          "WAN_SAC_ATTN": "0",
          "WAN_FLEX_MODE": "default",
          "WAN_FLEX_KOPT": "0",
          "WAN_GPU_BLOCKMASK": "1",
          "WAN_CACHE_ACTION_MASKS": "1",
          "WAN_FAST_ACTION_ATTN": "1",
          "WAN_FP32_ROPE": "0"
        }
      },
      {
        "id": "strict_lossless_train_p10",
        "name": "严格无损训练 · P10-w21 (1.238×)",
        "badge": "Lossless P10",
        "summary": "8× H20-3e · c26/s22 · 53,611.32 ms/步 · 100.45 GiB。改用 c30/s0 可降至 30.69 GiB，提速 1.130×。",
        "env": {
          "WAN_FSDP2": "1",
          "WAN_ULYSSES_SP": "4",
          "WAN_FAST_SPARSE_ATTN": "1",
          "WAN_FAST_SPARSE_ATTN_BACKEND": "triton",
          "WAN_COMPILE_BLOCK": "1",
          "WAN_CKPT_BLOCKS": "26",
          "WAN_SAC_ATTN": "22",
          "WAN_FLEX_MODE": "default",
          "WAN_FLEX_KOPT": "0",
          "WAN_GPU_BLOCKMASK": "1",
          "WAN_CACHE_ACTION_MASKS": "1",
          "WAN_FAST_ACTION_ATTN": "1",
          "WAN_FP32_ROPE": "0"
        }
      },
      {
        "id": "full_stack_train",
        "name": "全栈极速训练 · +Track 2B (P4 1.465× / P10 1.368×)",
        "badge": "Tier N2 (+2B)",
        "summary": "P4 选 c0/s0，17,145.69 ms/步。P10 选 c22/s22，48,533.54 ms/步。2B 仅供主动试验，零样本 GeoKPM 下降 2.38 pp。",
        "env": {
          "WAN_FSDP2": "1",
          "WAN_ULYSSES_SP": "4",
          "WAN_FAST_SPARSE_ATTN": "1",
          "WAN_FAST_SPARSE_ATTN_BACKEND": "triton",
          "WAN_COMPILE_BLOCK": "1",
          "WAN_CKPT_BLOCKS": "0",
          "WAN_SAC_ATTN": "0",
          "WAN_FLEX_MODE": "default",
          "WAN_FLEX_KOPT": "0",
          "WAN_GPU_BLOCKMASK": "1",
          "WAN_CACHE_ACTION_MASKS": "1",
          "WAN_FAST_ACTION_ATTN": "1",
          "WAN_FP32_ROPE": "1",
          "WAN_FP32_ROPE_FUSE_NORM": "1"
        }
      },
      {
        "id": "lossless_infer_50step",
        "name": "无损 50 步推理 · Tier B2 (1.76× N0)",
        "badge": "Infer N0",
        "summary": "DiT 697.56 s，端到端 744.44 s，显存 50.03 GiB。冻结评测 7/7 通过。",
        "env": {
          "WAN_HIER_INFER_KERNEL": "paged_plan",
          "WAN_BATCHED_CFG": "1",
          "WAN_SKIP_UNUSED_CACHED_MASKS": "1",
          "WAN_CACHE_ACTION_MASKS": "1",
          "WAN_HOST_KV_CURSORS": "1",
          "WAN_CACHE_TEXT_KV": "1",
          "WAN_CACHE_NEG_PROMPT_OFFLOAD_T5": "1",
          "WAN_ASYNC_VAE_SAVE": "1",
          "WAN_BATCHED_VAE_DECODE": "0",
          "WAN_FP32_ROPE": "0"
        }
      },
      {
        "id": "distill_accelerated",
        "name": "加速蒸馏 · Tier B3 Low-VRAM (1.492× / -41.9% VRAM)",
        "badge": "Distill B3",
        "summary": "每周期 185.6 s，分配显存 35.69 GiB。改用 MULTICS_DISTILL_CPU_SNAPSHOT=0 可选 184.0 s 的极速档。",
        "env": {
          "WAN_FLEX_MODE": "default",
          "WAN_FLEX_KOPT": "0",
          "WAN_HIER_BLOCKMASK_COMPILE": "1",
          "WAN_HIER_INFER_KERNEL": "sdpa",
          "MULTICS_DISTILL_FAST_WINDOW": "1",
          "MULTICS_DISTILL_FAST_ROLLOUT": "1",
          "MULTICS_DISTILL_FAST_GATHER": "1",
          "MULTICS_DISTILL_FAST_SNAPSHOT": "1",
          "MULTICS_DISTILL_COMPILE": "1",
          "MULTICS_DISTILL_FUSED_ADAMW": "1",
          "MULTICS_DISTILL_CPU_SNAPSHOT": "1"
        }
      }
    ],
    "env_help": {
      "WAN_FSDP2": "让各张显卡共同保存参数、梯度和优化器状态，减少单卡常驻显存。",
      "WAN_ULYSSES_SP": "指定共同处理一条长序列的显卡数。4 表示按序列分给四张卡。",
      "WAN_FSDP2_PARAM_DTYPE": "设置参数的存储精度。fp32_master 保留高精度主权重。",
      "WAN_FAST_SPARSE_ATTN": "只对掩码允许的瓦片执行快速注意力计算。",
      "WAN_FAST_SPARSE_ATTN_BACKEND": "选择稀疏注意力实现。triton 指定自研的 64×64 算子。",
      "WAN_COMPILE_BLOCK": "编译一个 Transformer 块的运算图，减少重复调度。",
      "WAN_CKPT_BLOCKS": "设置启用激活检查点的层数 c。前向少存中间量，反向按需重算。",
      "WAN_SAC_ATTN": "设置选择性保留注意力结果的层数 s，减少反向重算并增加显存占用。",
      "WAN_FLEX_MODE": "设置 FlexAttention 工作模式。实测预设沿用 default。",
      "WAN_FLEX_KOPT": "控制 FlexAttention 的内核优化选项。实测预设为 0。",
      "WAN_GPU_BLOCKMASK": "由 GPU 并行生成标明可见区域的块掩码。",
      "WAN_CACHE_ACTION_MASKS": "缓存控制动作可见范围的掩码，避免每步重建。",
      "WAN_FAST_ACTION_ATTN": "启用动作交叉注意力的快速实现，把按键与对应画面关联。",
      "WAN_FP32_ROPE": "改用 FP32 旋转位置编码。零样本 GeoKPM 下降 2.38 pp，默认值为 0。",
      "WAN_FP32_ROPE_FUSE_NORM": "与 FP32 RoPE 同时使用，将 RMSNorm 融入同一算子，可能改变中间舍入。",
      "WAN_HIER_INFER_KERNEL": "选择分层注意力推理实现。paged_plan 使用分页计划，sdpa 使用缩放点积注意力。",
      "WAN_BATCHED_CFG": "将有条件和无条件两次预测合成一批，减少单独调度。",
      "WAN_SKIP_UNUSED_CACHED_MASKS": "跳过当前推理路径用不到的缓存掩码。",
      "WAN_HOST_KV_CURSORS": "用主机端游标记录注意力键和值的缓存位置。",
      "WAN_CACHE_TEXT_KV": "复用固定文本提示对应的注意力键和值。",
      "WAN_CACHE_NEG_PROMPT_OFFLOAD_T5": "缓存负向提示的编码后，将 T5 文本编码器移出显存。",
      "WAN_ASYNC_VAE_SAVE": "异步保存解码视频，减少等待写盘的时间。",
      "WAN_BATCHED_VAE_DECODE": "合批解码多个视角。0 保留 N0 路径，1 切换到有数值差异的 N1。",
      "WAN_HIER_BLOCKMASK_COMPILE": "编译分层注意力的块掩码构建过程。",
      "MULTICS_DISTILL_FAST_WINDOW": "加速蒸馏训练时对局部时间窗的处理。",
      "MULTICS_DISTILL_FAST_ROLLOUT": "加速学生模型根据之前生成的画面继续预测。",
      "MULTICS_DISTILL_FAST_GATHER": "使用快速路径汇集蒸馏计算所需的数据。",
      "MULTICS_DISTILL_FAST_SNAPSHOT": "启用快速快照，缩短保存训练状态的时间。",
      "MULTICS_DISTILL_COMPILE": "编译蒸馏训练中的运算，降低反复执行的调度开销。",
      "MULTICS_DISTILL_FUSED_ADAMW": "合并 AdamW 优化器的多项参数更新操作。",
      "MULTICS_DISTILL_CPU_SNAPSHOT": "把快照放入主机内存。1 优先节约显存，0 优先缩短周期。"
    }
  },
  "stage_b": {
    "track_3a": {
      "audit_verdict": "PASS",
      "csv_total": 173,
      "train_csvs": 61,
      "train_csv_breakdown": {
        "P2": 1,
        "P4": 30,
        "P6": 15,
        "P8": 3,
        "P10": 12
      },
      "excluded_train_matches": 20,
      "excluded_union_matches": 21,
      "leakage_finding": "first100.full.csv 与 v47 的 Stage-2 训练集共享 1 场比赛中的 1 个回合（match_id=2391949）。旧清单 p1-2-3-4_test 去除重叠后只剩对局 2391952（de_inferno）。",
      "files_verified": "2,100 / 2,100 (4.02 GiB, 0 dropped)",
      "val90r": {
        "rows": 100,
        "rounds": 90,
        "matches": 81,
        "spawn": 9,
        "post_spawn": 91,
        "sha256": "8c1c24f177f69f39..."
      },
      "val60r": {
        "rows": 67,
        "rounds": 60,
        "matches": 54,
        "spawn": 5,
        "post_spawn": 62,
        "sha256": "1f22b5525b694c3b..."
      },
      "map_distribution": [
        {
          "map": "de_anubis",
          "val90r_rounds": 20,
          "val90r_clips": 20,
          "val60r_rounds": 14,
          "val60r_clips": 14
        },
        {
          "map": "de_dust2",
          "val90r_rounds": 20,
          "val90r_clips": 20,
          "val60r_rounds": 13,
          "val60r_clips": 13
        },
        {
          "map": "de_inferno",
          "val90r_rounds": 10,
          "val90r_clips": 20,
          "val60r_rounds": 7,
          "val60r_clips": 14
        },
        {
          "map": "de_mirage",
          "val90r_rounds": 20,
          "val90r_clips": 20,
          "val60r_rounds": 13,
          "val60r_clips": 13
        },
        {
          "map": "de_overpass",
          "val90r_rounds": 20,
          "val90r_clips": 20,
          "val60r_rounds": 13,
          "val60r_clips": 13
        }
      ],
      "acceptance_scorecard": [
        {
          "check": "clean_install",
          "status": "passed",
          "evidence": "Eval Py3.12 (38 pkgs, 40s) + Infer Py3.13 (130 pkgs, 59s), 无回退 venv"
        },
        {
          "check": "inference-assets.json",
          "status": "passed",
          "evidence": "1,712 文件清单 (685,725 B)，异地重定向 asset_manifest verify rc=0"
        },
        {
          "check": "original_v47_baseline",
          "status": "passed",
          "evidence": "400 clips 7/7 指标在容差内 (GeoKPM 54.1789%, PSNR 18.0993)"
        },
        {
          "check": "metric_repeatability",
          "status": "passed",
          "evidence": "2× GPU 重跑 exact_match=true，differences=[]，6 产物 SHA256 逐字节一致"
        },
        {
          "check": "generation_repeatability",
          "status": "partial_subset",
          "evidence": "7 张 GPU 的 7/7 行，共 28 段视频、1.04B 个 RGB 像素，5 级比对均 100% bit_exact。首行无钩子对照 zero_perturbation_verified=true。"
        },
        {
          "check": "camera (SfM) / infer100",
          "status": "not_run",
          "evidence": "留待 Stage C Track C1 在单 Pod 完整闭环执行"
        }
      ],
      "source": "stage_b/3a_eval_ruler/RESULTS_3A.md"
    },
    "track_3b": {
      "audit_verdict": "PASS",
      "scientific_verdict": "INCONCLUSIVE_OR_OTHER_MECHANISM",
      "caveat": "Rung-2 的 6 个十人回合来自同一场留出对局 2391951（de_ancient，训练重叠为 0）。独立对局 n=1，Holm p=1.0，局内统计仅供探索。v47 已开启 simplex_pool_size=10 和 simplex_train_sample_vertex_ids=True，训练见过全部顶点。",
      "roterr_unit_note": "RotErr 单位为 rad (42 帧累计弧度)，英文标注为 rad (42f sum)。",
      "part_a_gate": {
        "scope": "8 连续窗口 (2391951/r01) · 904 几何观测 × 4 层 = 3,616 层级记录 (n_static=0 缺 Awpy 网格)",
        "models": [
          {
            "id": "Pose-Only",
            "label": "仅位姿 3 特征逻辑回归基线",
            "auroc": 0.80301,
            "ci_lo": null,
            "ci_hi": null,
            "ece": null,
            "gain": 0,
            "per_layer": null,
            "note": "Leave-one-clip-out 非循环对照"
          },
          {
            "id": "V25",
            "label": "V25 (视觉监督 RICE 25k)",
            "auroc": 0.79225,
            "ci_lo": 0.58731,
            "ci_hi": 0.89202,
            "ece": 0.54542,
            "gain": -0.01076,
            "per_layer": [
              0.8315,
              0.7773,
              0.7582,
              0.8115
            ],
            "note": "下界 0.587 < 0.60 且未超位姿基线 (-0.011)"
          },
          {
            "id": "G25",
            "label": "G25 (无监督 RICE 25k)",
            "auroc": 0.56415,
            "ci_lo": 0.51166,
            "ci_hi": 0.58756,
            "ece": 0.64449,
            "gain": -0.23886,
            "per_layer": [
              0.4543,
              0.6473,
              0.6821,
              0.643
            ],
            "note": "接近随机，本场低于位姿基线 (-0.239)"
          },
          {
            "id": "G20",
            "label": "G20 (无监督 RICE 20k)",
            "auroc": 0.5473,
            "ci_lo": 0.48826,
            "ci_hi": 0.58341,
            "ece": 0.6309,
            "gain": -0.25571,
            "per_layer": [
              0.4659,
              0.6236,
              0.6057,
              0.6335
            ],
            "note": "接近随机，本场低于位姿基线 (-0.256)"
          }
        ]
      },
      "cam_qk_tap": {
        "round_note": "CamQKTap 在第 0 轮（r06/f330）记录 30 层数据。max rho_q = 0.01470 (L27 p9)，89/300 > 1%，min kappa_q = 0.99988。H1 锚点互换（+0.000034 MSE）与平移裁剪（-0.000006 MSE）均未缩小阵营差距。",
        "team0_median_rho_a": 0.008158,
        "team1_median_rho_a": 0.00988,
        "team0_median_rho_swap": 0.009203,
        "team1_median_rho_swap": 0.008726,
        "max_rho_q": 0.0147,
        "min_kappa_q": 0.99988,
        "gt_1pct_ratio": "89 / 300",
        "layers": [
          {
            "layer": 0,
            "t0_rho_a": 0.00523,
            "t1_rho_a": 0.00463,
            "max_rho_a": 0.00597,
            "min_kappa_a": 0.99998,
            "t0_rho_swap": 0.00526,
            "t1_rho_swap": 0.0059,
            "gt_1pct_count": 0
          },
          {
            "layer": 1,
            "t0_rho_a": 0.01171,
            "t1_rho_a": 0.01122,
            "max_rho_a": 0.01301,
            "min_kappa_a": 0.99992,
            "t0_rho_swap": 0.0121,
            "t1_rho_swap": 0.01194,
            "gt_1pct_count": 10
          },
          {
            "layer": 2,
            "t0_rho_a": 0.0096,
            "t1_rho_a": 0.01019,
            "max_rho_a": 0.01091,
            "min_kappa_a": 0.99994,
            "t0_rho_swap": 0.01008,
            "t1_rho_swap": 0.00927,
            "gt_1pct_count": 3
          },
          {
            "layer": 3,
            "t0_rho_a": 0.00838,
            "t1_rho_a": 0.00923,
            "max_rho_a": 0.00949,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00904,
            "t1_rho_swap": 0.00826,
            "gt_1pct_count": 0
          },
          {
            "layer": 4,
            "t0_rho_a": 0.00821,
            "t1_rho_a": 0.00918,
            "max_rho_a": 0.00966,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00889,
            "t1_rho_swap": 0.00819,
            "gt_1pct_count": 0
          },
          {
            "layer": 5,
            "t0_rho_a": 0.00884,
            "t1_rho_a": 0.00956,
            "max_rho_a": 0.0099,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00957,
            "t1_rho_swap": 0.00896,
            "gt_1pct_count": 0
          },
          {
            "layer": 6,
            "t0_rho_a": 0.00812,
            "t1_rho_a": 0.00842,
            "max_rho_a": 0.00885,
            "min_kappa_a": 0.99996,
            "t0_rho_swap": 0.00866,
            "t1_rho_swap": 0.00868,
            "gt_1pct_count": 0
          },
          {
            "layer": 7,
            "t0_rho_a": 0.01111,
            "t1_rho_a": 0.01116,
            "max_rho_a": 0.01197,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.0125,
            "t1_rho_swap": 0.01163,
            "gt_1pct_count": 10
          },
          {
            "layer": 8,
            "t0_rho_a": 0.01139,
            "t1_rho_a": 0.01115,
            "max_rho_a": 0.01264,
            "min_kappa_a": 0.99992,
            "t0_rho_swap": 0.01219,
            "t1_rho_swap": 0.01176,
            "gt_1pct_count": 8
          },
          {
            "layer": 9,
            "t0_rho_a": 0.01063,
            "t1_rho_a": 0.01192,
            "max_rho_a": 0.01335,
            "min_kappa_a": 0.99991,
            "t0_rho_swap": 0.01274,
            "t1_rho_swap": 0.0122,
            "gt_1pct_count": 9
          },
          {
            "layer": 10,
            "t0_rho_a": 0.01014,
            "t1_rho_a": 0.01102,
            "max_rho_a": 0.01156,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.01204,
            "t1_rho_swap": 0.01062,
            "gt_1pct_count": 7
          },
          {
            "layer": 11,
            "t0_rho_a": 0.00882,
            "t1_rho_a": 0.01011,
            "max_rho_a": 0.01076,
            "min_kappa_a": 0.99994,
            "t0_rho_swap": 0.01077,
            "t1_rho_swap": 0.00952,
            "gt_1pct_count": 4
          },
          {
            "layer": 12,
            "t0_rho_a": 0.00847,
            "t1_rho_a": 0.01041,
            "max_rho_a": 0.01161,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.01008,
            "t1_rho_swap": 0.00925,
            "gt_1pct_count": 4
          },
          {
            "layer": 13,
            "t0_rho_a": 0.00898,
            "t1_rho_a": 0.01142,
            "max_rho_a": 0.01298,
            "min_kappa_a": 0.99991,
            "t0_rho_swap": 0.01092,
            "t1_rho_swap": 0.00942,
            "gt_1pct_count": 5
          },
          {
            "layer": 14,
            "t0_rho_a": 0.0081,
            "t1_rho_a": 0.01048,
            "max_rho_a": 0.01171,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.01062,
            "t1_rho_swap": 0.00878,
            "gt_1pct_count": 5
          },
          {
            "layer": 15,
            "t0_rho_a": 0.00783,
            "t1_rho_a": 0.01043,
            "max_rho_a": 0.01238,
            "min_kappa_a": 0.99992,
            "t0_rho_swap": 0.0092,
            "t1_rho_swap": 0.00844,
            "gt_1pct_count": 3
          },
          {
            "layer": 16,
            "t0_rho_a": 0.00735,
            "t1_rho_a": 0.00989,
            "max_rho_a": 0.01167,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.0088,
            "t1_rho_swap": 0.00786,
            "gt_1pct_count": 1
          },
          {
            "layer": 17,
            "t0_rho_a": 0.00651,
            "t1_rho_a": 0.00929,
            "max_rho_a": 0.01149,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.00763,
            "t1_rho_swap": 0.00743,
            "gt_1pct_count": 1
          },
          {
            "layer": 18,
            "t0_rho_a": 0.00617,
            "t1_rho_a": 0.00816,
            "max_rho_a": 0.00931,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00727,
            "t1_rho_swap": 0.00677,
            "gt_1pct_count": 0
          },
          {
            "layer": 19,
            "t0_rho_a": 0.00593,
            "t1_rho_a": 0.0079,
            "max_rho_a": 0.00907,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00679,
            "t1_rho_swap": 0.00656,
            "gt_1pct_count": 0
          },
          {
            "layer": 20,
            "t0_rho_a": 0.00683,
            "t1_rho_a": 0.00843,
            "max_rho_a": 0.00907,
            "min_kappa_a": 0.99996,
            "t0_rho_swap": 0.00808,
            "t1_rho_swap": 0.00736,
            "gt_1pct_count": 0
          },
          {
            "layer": 21,
            "t0_rho_a": 0.00544,
            "t1_rho_a": 0.00746,
            "max_rho_a": 0.00903,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00651,
            "t1_rho_swap": 0.00639,
            "gt_1pct_count": 0
          },
          {
            "layer": 22,
            "t0_rho_a": 0.00432,
            "t1_rho_a": 0.00607,
            "max_rho_a": 0.00741,
            "min_kappa_a": 0.99997,
            "t0_rho_swap": 0.00501,
            "t1_rho_swap": 0.00516,
            "gt_1pct_count": 0
          },
          {
            "layer": 23,
            "t0_rho_a": 0.00404,
            "t1_rho_a": 0.00608,
            "max_rho_a": 0.00743,
            "min_kappa_a": 0.99996,
            "t0_rho_swap": 0.00466,
            "t1_rho_swap": 0.00534,
            "gt_1pct_count": 0
          },
          {
            "layer": 24,
            "t0_rho_a": 0.00637,
            "t1_rho_a": 0.00882,
            "max_rho_a": 0.01052,
            "min_kappa_a": 0.99993,
            "t0_rho_swap": 0.00747,
            "t1_rho_swap": 0.00763,
            "gt_1pct_count": 1
          },
          {
            "layer": 25,
            "t0_rho_a": 0.00658,
            "t1_rho_a": 0.00839,
            "max_rho_a": 0.00978,
            "min_kappa_a": 0.99995,
            "t0_rho_swap": 0.00746,
            "t1_rho_swap": 0.00739,
            "gt_1pct_count": 0
          },
          {
            "layer": 26,
            "t0_rho_a": 0.00815,
            "t1_rho_a": 0.01156,
            "max_rho_a": 0.01396,
            "min_kappa_a": 0.99989,
            "t0_rho_swap": 0.0095,
            "t1_rho_swap": 0.00932,
            "gt_1pct_count": 4
          },
          {
            "layer": 27,
            "t0_rho_a": 0.00879,
            "t1_rho_a": 0.01191,
            "max_rho_a": 0.0147,
            "min_kappa_a": 0.99988,
            "t0_rho_swap": 0.01016,
            "t1_rho_swap": 0.00981,
            "gt_1pct_count": 5
          },
          {
            "layer": 28,
            "t0_rho_a": 0.00892,
            "t1_rho_a": 0.01176,
            "max_rho_a": 0.01353,
            "min_kappa_a": 0.9999,
            "t0_rho_swap": 0.01046,
            "t1_rho_swap": 0.00962,
            "gt_1pct_count": 5
          },
          {
            "layer": 29,
            "t0_rho_a": 0.00892,
            "t1_rho_a": 0.01046,
            "max_rho_a": 0.01236,
            "min_kappa_a": 0.99992,
            "t0_rho_swap": 0.00894,
            "t1_rho_swap": 0.01067,
            "gt_1pct_count": 4
          }
        ]
      },
      "part_b_arms": [
        {
          "id": "GT",
          "label": "GT 真值对照",
          "sfm_valid_n": 55,
          "sfm_valid_pct": 91.67,
          "roterr_common_rad": 0.354,
          "roterr_worst_rad": 4.567,
          "transerr_common": 3.699,
          "cammc_common": 3.916,
          "geokpm_all": 47.99,
          "psnr": null,
          "lpips": null,
          "fvd": null,
          "action_bal": null,
          "tf_mse": null,
          "periods": [
            58.12,
            53,
            39.24,
            32.44
          ]
        },
        {
          "id": "A",
          "label": "Arm A (零样本基线)",
          "sfm_valid_n": 14,
          "sfm_valid_pct": 23.33,
          "roterr_common_rad": 2.044,
          "roterr_worst_rad": 25.422,
          "transerr_common": 11.588,
          "cammc_common": 12.955,
          "geokpm_all": 28.36,
          "psnr": 16.016,
          "lpips": 0.4941,
          "fvd": 467.12,
          "action_bal": 63.74,
          "tf_mse": 0.333613,
          "periods": [
            46.03,
            29.91,
            15.39,
            12.97
          ]
        },
        {
          "id": "B",
          "label": "Arm B (拓扑上限 K_max≤4)",
          "sfm_valid_n": 15,
          "sfm_valid_pct": 25,
          "roterr_common_rad": 2.288,
          "roterr_worst_rad": 25.034,
          "transerr_common": 10.196,
          "cammc_common": 12.233,
          "geokpm_all": 27.5,
          "psnr": 16.026,
          "lpips": 0.4943,
          "fvd": 432.58,
          "action_bal": 63.3,
          "tf_mse": 0.332564,
          "periods": [
            45.12,
            26.95,
            16.81,
            12.34
          ]
        },
        {
          "id": "C",
          "label": "Arm C (分角色 Log-N)",
          "sfm_valid_n": 19,
          "sfm_valid_pct": 31.67,
          "roterr_common_rad": 2.237,
          "roterr_worst_rad": 23.226,
          "transerr_common": 10.257,
          "cammc_common": 12.156,
          "geokpm_all": 28.5,
          "psnr": 15.934,
          "lpips": 0.4954,
          "fvd": 501.94,
          "action_bal": 63.01,
          "tf_mse": 0.333298,
          "periods": [
            45.67,
            28.72,
            18,
            12.19
          ]
        },
        {
          "id": "D",
          "label": "Arm D (B+C 联合干预)",
          "sfm_valid_n": 15,
          "sfm_valid_pct": 25,
          "roterr_common_rad": 2.192,
          "roterr_worst_rad": 24.944,
          "transerr_common": 9.663,
          "cammc_common": 11.581,
          "geokpm_all": 27.49,
          "psnr": 16.066,
          "lpips": 0.4926,
          "fvd": 426.62,
          "action_bal": 62.46,
          "tf_mse": 0.332459,
          "periods": [
            44.84,
            27.29,
            17.13,
            11.41
          ]
        }
      ],
      "period_labels": [
        "Period 0 (f1–44)",
        "Period 1 (f45–92)",
        "Period 2 (f93–140)",
        "Period 3 (f141–164)"
      ],
      "tf_extra": [
        {
          "cond": "C_global (朴素全局 Log-N)",
          "mse": 0.338309,
          "delta": "+0.004695 (6/6 变差)"
        },
        {
          "cond": "H1_anchor_swap (p5 锚点)",
          "mse": 0.333647,
          "delta": "+0.000034 (局内描述)"
        },
        {
          "cond": "H1_trel_clip (p4_p99=2.58316)",
          "mse": 0.333608,
          "delta": "-0.000006 (局内描述)"
        }
      ]
    },
    "track_3c": {
      "audit_verdict": "PASS",
      "pod1_status": "partial",
      "pod2_status": "partial",
      "honest_partial_note": "两个 Pod 均执行成功，科学验收为 partial。Pod 1 的 core_4p_p10_b2 未通过标定门槛，geokpm_valid=false。代码快照缺少 Multics_github/，未做原生 P4 和 GT IDM 校准。4P step3000 与 10P step1000 的比较受多因素混杂影响。Pod 2 只有一场独立对局 2391952（de_inferno，n=1），inferential_ok=false，Holm p=1.0，只能作描述性解读。",
      "pod1_ue5": {
        "sampson_naive_px": 15.47,
        "sampson_true_px": 0.523,
        "sampson_ratio": 29.6,
        "gt_geokpm_pair_macro_naive": 36.67,
        "gt_geokpm_pair_macro_true": 64.06,
        "gt_geokpm_pair_macro_gain_pp": 27.38,
        "gt_geokpm_clustered_naive": 32.77,
        "gt_geokpm_clustered_true": 61.94,
        "gt_geokpm_clustered_gain_pp": 29.18,
        "gt_clustered_ci": "[+10.14, +88.54] pp (6 matches, p=0.03125)",
        "cells": [
          {
            "id": "core_10p_b1",
            "label": "UE5 10P step1000 (Batch-1 ID)",
            "steps": "5.5k / w=7",
            "psnr": 16.78,
            "lpips": 0.4838,
            "drift_lpips": 0.3328,
            "geokpm_73": 21.77,
            "geokpm_57": 28.34,
            "cal_valid": true,
            "idm_raw": 68.74,
            "idm_bal": 53.79
          },
          {
            "id": "core_4p_p10_b1",
            "label": "UE5 4P step3000 → 10P (Batch-1 ID)",
            "steps": "16.25k / w=21",
            "psnr": 16.92,
            "lpips": 0.4457,
            "drift_lpips": 0.3138,
            "geokpm_73": 22.06,
            "geokpm_57": 35.46,
            "cal_valid": true,
            "idm_raw": 68.36,
            "idm_bal": 53.15
          },
          {
            "id": "core_4p_p10_b2",
            "label": "UE5 4P step3000 → 10P (UE7B OOD 备选)",
            "steps": "16.25k / w=21",
            "psnr": 12.4,
            "lpips": 0.6089,
            "drift_lpips": 0.4187,
            "geokpm_73": 10.33,
            "geokpm_57": 6.17,
            "cal_valid": false,
            "idm_raw": 73.86,
            "idm_bal": 53.63
          }
        ],
        "hidden_lead_pp": 7.12,
        "ue7b_psnr_drop_db": -4.52,
        "idm_bal_range": "53.15% – 53.79% (未校准 OOD)",
        "wall_min": 113,
        "vfov_true": 57.6216,
        "vfov_naive": 73.74,
        "ue7b_vs_static_db": -2.59
      },
      "pod2_n4": {
        "steps": 80,
        "matches_n": 1,
        "match_id": "2391952 (de_inferno)",
        "arms": [
          {
            "id": "arm1",
            "label": "Arm 1 · P' 基线 (cp=0.0)",
            "wall_s": 1523,
            "rel_cost": 1,
            "tf_mse": 0.35535,
            "c1_psnr": 13.68,
            "c2_psnr": 11.24,
            "c1_lpips": 0.5336,
            "c2_lpips": 0.6829,
            "lpips_drift": 0.1493,
            "c1_geokpm": 22.1,
            "c2_geokpm": 12.24,
            "c1_action": 96.23,
            "c2_action": 92.69
          },
          {
            "id": "arm2",
            "label": "Arm 2 · P' + CP0.5",
            "wall_s": 1523,
            "rel_cost": 1,
            "tf_mse": 0.35204,
            "c1_psnr": 13.63,
            "c2_psnr": 10.31,
            "c1_lpips": 0.5346,
            "c2_lpips": 0.6964,
            "lpips_drift": 0.1618,
            "c1_geokpm": 22.63,
            "c2_geokpm": 12.32,
            "c1_action": 96.14,
            "c2_action": 93.14
          },
          {
            "id": "arm3",
            "label": "Arm 3 · P' + CP0.5 + HierDeltaMem",
            "wall_s": 3308,
            "rel_cost": 2.17,
            "tf_mse": 0.35581,
            "c1_psnr": 12.78,
            "c2_psnr": 10.4,
            "c1_lpips": 0.5641,
            "c2_lpips": 0.6933,
            "lpips_drift": 0.1292,
            "c1_geokpm": 19.77,
            "c2_geokpm": 10.73,
            "c1_action": 96.23,
            "c2_action": 93.59
          }
        ],
        "delta_mem_diag": {
          "keys_verified": "132 / 132",
          "gammas_frozen": "18 / 18 全部停在 -4.000 (sigmoid=0.018)",
          "o_agent_norm": 0.0882,
          "q_agent_norm": 0.0855,
          "brownian_floor": 0.1118,
          "active_gate": 0.27,
          "zero_out_delta_mse": 0.00000634,
          "cost_multiplier": 2.17,
          "val90r_contiguity_note": "独立连续性审计确认 val90r 含 0 个 ≥3 连续行回合，未来多块长程评估须从 Track 3A 清单构建独立连续窗口集 (n≥6 对局)。"
        },
        "wall_min": 246,
        "R": 2,
        "frames": 321,
        "inferential_ok": false
      },
      "scientific_verdict": "partial"
    }
  },
  "stage_c": {
    "schema_note": "budget_min 与 key_design 记录 Phase 0 设计。实测判定、统计表和执行记录见各轨道 live_results。",
    "tracks": [
      {
        "id": "C1",
        "slug": "c1_val90r",
        "title": "C1 · val90r 无泄漏基线与相机重建验收",
        "subtitle": "用 5 张地图、81 场独立对局的 90 个回合建立新基线，并检查旧评测能否复现。",
        "status": "H20-3e 实测完成 · Codex 6.3 Ultra 审计 PASS",
        "budget_min": "215–221 min (1× 8× H20-3e)",
        "opus_cost_usd": 1.78,
        "opus_thinking_tokens": 71534,
        "core_question": "旧评测 first100 与训练集共享一场比赛，得分差距有多少来自地图和对局构成？用 COLMAP 3.11 和 GLOMAP 1.0 重跑两次，相机评测能复现吗？",
        "key_design": [
          "8 张卡各用独立进程生成 val90r 视频，共 400 段。CPU 同时用 32 或 40 个工作进程做 SfM 重建。",
          "对 first100 的相机评测重复两次。另在 val90r 的 400 段真值视频上跑 SfM，作为重建可行性的对照。",
          "Inferno 的一场对局占 20% 权重。按地图分层重复抽样（Bootstrap）估算置信区间，减少混合抽样带来的失真。",
          "核验 evaluation/ 冻结清单 79/79。首行先行试跑，若 PSNR 低于 12 dB 则停止。"
        ],
        "schematic_type": "c1_pipeline",
        "live_results": {
          "verdict": "val90r 基线 / R_FAIL",
          "verdict_tone": "alert",
          "headline_cn": "新基线已建立，旧相机评测未通过复现验收",
          "plain_takeaway": "换用没有训练重叠的比赛后，400 段生成视频中有 166 段能重建相机轨迹。旧评测两次重跑都接近历史分数，但两次的平移误差相差 3.10%，超过预设的 3.00%。",
          "metrics": [
            {"label":"PSNR · 画面保真度 ↑","value":"16.289 dB","detail":"Est C 95% CI [15.8517, 16.7468] dB"},
            {"label":"LPIPS · 感知差异 ↓","value":"0.4750","detail":"Est C 95% CI [0.4577, 0.4918]"},
            {"label":"GeoKPM · GT ≥ 50% ↑","value":"36.73%","detail":"717 对 · 真值 82.66% / 打乱 12.16%"},
            {"label":"SfM 有效率 ↑","value":"41.5%","detail":"166/400 · Est C 95% CI [35.5%, 47.5%]"},
            {"label":"RotErr · rad (42f sum) ↓","value":"5.928 rad","detail":"Est C 6.0375 rad · 95% CI [4.8113, 7.4072] rad"},
            {"label":"TransErr / CamMC ↓","value":"12.837 / 17.304","detail":"val90r 生成视频 · 仅统计重建有效样本"}
          ],
          "tables": [
            {
              "id": "baseline",
              "title": "官方基线 · val90r 与嵌套 val60r",
              "headers": ["指标","val90r","Est C","Est C 95% CI","val60r"],
              "rows": [
                ["PSNR ↑ (dB)","16.2890","16.2890","[15.8517, 16.7468]","16.3670"],
                ["SSIM ↑","0.5429","0.5429","[0.5305, 0.5555]","0.5473"],
                ["LPIPS ↓","0.4750","0.4750","[0.4577, 0.4918]","0.4801"],
                ["FID ↓","22.4625","—","—","25.9561"],
                ["FVD ↓","152.6688","—","—","186.7783"],
                ["GeoKPM ↑ (GT ≥ 50%)","36.7314%","36.8819%","[29.0345%, 42.8266%]","37.1543%"],
                ["Action ↑","93.7396%","—","扣留","93.84%"],
                ["SfM Valid ↑","41.5%","—","[35.5%, 47.5%]","40.67%"],
                ["RotErr ↓ · rad (42f sum)","5.9282","6.0375","[4.8113, 7.4072]","5.7942"],
                ["TransErr ↓","12.8373","12.8200","[11.0904, 14.5249]","11.7056"],
                ["CamMC ↓","17.3038","17.3850","[15.3927, 19.4364]","16.0690"]
              ],
              "note": "val90r 覆盖 400 视频 / 90 回合 / 81 场 / 5 地图。val60r 为 268 视频 / 60 回合 / 54 场。Est C 按地图分层 Bootstrap，B=10,000。GeoKPM 的 Est B 为 25.6018%。FID 约 22.463，FVD 约 152.67，标记 fvd_rank_deficient。生成侧 COLMAP 3.11 / GLOMAP 1.0 处理 400/400，基础设施错误为 0。"
            },
            {
              "id": "bridge",
              "title": "GeoKPM · 对齐选取视角对的规则",
              "headers": ["评测集与规则","视角对","生成","真值 GT","打乱 GT"],
              "rows": [
                ["val90r · 视锥 GT ≥ 50%","717","36.73%","82.66%","12.16%"],
                ["first100 · 视锥 GT ≥ 50%","649","37.40%","80.79%","—"],
                ["first100 · MEt3R","879","54.18%","84.56%","—"],
                ["val90r · 全部视角对","2,380","18.68%","30.54%","10.46%"]
              ],
              "note": "frustum_no_met3r 标定门控 PASS，保留率 30.1%。全视角对受遮挡稀释，仅作诊断（overall_occlusion_diluted）。first100 分解为 both=50.56%、met3r_only=55.97%、frustum_only=13.74%。"
            },
            {
              "id": "action",
              "title": "动作还原 · 23 键 IDM，未掩码",
              "headers": ["指标","生成","真值 GT","对照或精确值"],
              "rows": [
                ["Action ↑","93.74%","95.15%","全负基线 93.35%"],
                ["Balanced Acc ↑","65.51%","76.25%","—"],
                ["Macro-F1 ↑","0.2790","0.3700","—"],
                ["Mouse MSE ↓","0.01373","0.01042","0.013727"]
              ],
              "note": "10 项分层汇总 100% 完整，4 玩家精度为 93.21%–94.09%。单回合 JSON 完成 88/90，缺 2 回合，原因未确认。按严格线性门控扣留 Action Bootstrap CI。"
            },
            {
              "id": "strata",
              "title": "val90r · 地图和出生阶段分层",
              "headers": ["分层","视频 / 场","PSNR (dB)","SSIM","LPIPS","GeoKPM (GT ≥ 50%)","Action","SfM Valid","RotErr · rad (42f sum)","TransErr","CamMC"],
              "rows": [
                ["de_anubis","80 / 20","16.101","0.5468","0.4908","34.01%","94.12%","45.0% (36/80)","6.892","13.031","18.496"],
                ["de_dust2","80 / 20","17.231","0.5886","0.4335","34.27%","93.31%","43.8% (35/80)","5.240","11.461","15.158"],
                ["de_inferno †","80 / 1","16.080","0.4955","0.4632","41.13%","92.74%","55.0% (44/80)","4.981","13.480","17.102"],
                ["de_mirage","80 / 20","16.070","0.5661","0.4879","40.70%","93.96%","31.2% (25/80)","6.540","11.711","16.819"],
                ["de_overpass","80 / 20","15.963","0.5176","0.4997","34.30%","94.56%","32.5% (26/80)","6.535","14.416","19.351"],
                ["spawn","36 / 9","15.220","0.5162","0.5050","54.42%","97.01%","25.0% (9/36)","12.502","8.412","20.945"],
                ["post_spawn","364 / 73","16.395","0.5455","0.4720","32.29%","93.42%","43.1% (157/364)","5.551","13.091","17.095"]
              ],
              "note": "† Inferno 只来自一场对局，置信区间按回合聚类。未稀释的视角对占比在 spawn 为 66.7%，post_spawn 为 26.5%。"
            },
            {
              "id": "camera",
              "title": "first100 · camera142 历史基线与两次重跑",
              "headers": ["测试","子集覆盖","总有效","RotErr · rad (42f sum)","TransErr","CamMC"],
              "rows": [
                ["camera142","历史基线","209/400","2.434","11.67","13.21"],
                ["Repeat 1","141/142","207/400","2.394","12.207","13.659"],
                ["Repeat 2","142/142","206/400","2.346","11.693","13.193"]
              ],
              "note": "H1–H3 全部 PASS，历史偏差 0.13%–4.03% ≤ 5%。共同有效 203 段，0/203 bit-exact。compare-runs 变动 233 键，rc=1，check-baseline rc=1。"
            },
            {
              "id": "reruns",
              "title": "两次重跑 · 203 个共同有效视频的相对差异",
              "headers": ["R2 指标","相对差异","门槛","判定"],
              "rows": [
                ["RotErr · rad (42f sum)","1.69%","3.00%","PASS"],
                ["TransErr","3.10%","3.00%","FAIL"],
                ["CamMC","2.22%","3.00%","PASS"]
              ],
              "note": "R1 的 Jaccard 为 0.9667，McNemar p=1.0，PASS。R2 因 TransErr 3.102% > 3.00% 而 FAIL。R3 PASS。总判定 R_FAIL，official_repo_acceptance_pass = False，STATUS.md 的 camera 项仍未关闭。"
            },
            {
              "id": "shares",
              "title": "first100 − val90r · 观测代数拆解",
              "headers": ["指标","地图 / 对局构成","泄漏相关"],
              "rows": [
                ["PSNR","87.9%","12.1%"],
                ["LPIPS","75.1%","24.9%"],
                ["GeoKPM · GT ≥ 50%","75.1%","24.9%"],
                ["Action","93.3%","6.7%"],
                ["RotErr · rad (42f sum)","82.5%","17.5%"],
                ["CamMC","62.3%","37.7%"],
                ["SfM Valid","45.9%","54.1%"],
                ["TransErr","19.9%","80.1%"]
              ],
              "note": "拆解残差 ≤ 4e-6。SSIM 构成项 -0.0500 与泄漏相关项 +0.0076 方向相反，单独报告。"
            },
            {
              "id": "rounds",
              "title": "de_overpass · 对局 2391949 的回合反转",
              "headers": ["样本","PSNR (dB)","LPIPS","训练重叠"],
              "rows": [
                ["r20","14.49","0.5481","直接重叠 · v47 Stage-2 P4 训练 CSV 21 行，first100 1 行"],
                ["干净 Overpass","15.96","0.4997","20 场独立干净对局"],
                ["r21","17.52","0.4024","仅同局，未进 P4 训练"]
              ],
              "note": "整局相对 20 场干净对局的 9 项指标都向好，PSNR +1.37 dB、LPIPS -0.0882、SfM +34.7 pp。GT 校正后的 GeoKPM 差值为 -3.00 pp。泄漏侧 n_matches=1，最小秩 p = 2/21 = 0.0952，0/3 视觉指标超出 95% 预测区间，预注册结论 inconclusive。"
            }
          ],
          "caveats": [
            "泄漏归因仍为 inconclusive。只有一场重叠比赛，直接进入训练的 r20 得分反而更低。拆解占比不能解释为训练泄漏造成的因果效应。",
            "真值 SfM 有效 355/400（88.8%）。处理真值时有 1/400 段触发 GLOMAP SIGABRT（rc=-6），官方 GT 条件相机分析为 null。",
            "单回合动作记录缺 2/90，未发布 Action 置信区间。Inferno 仅一场，无法估计地图内跨场波动。"
          ],
          "provenance": {
            "artifact": "stage_c/c1_val90r/RESULTS_C1.md",
            "sha256_prefix": "b937b6a0b708",
            "execution": [
              "单 Pod · 8× H20-3e · 命令 16,083 s（4h 28m 03s，code=0），Koala 16,093 s，编排 15,923.5 s。",
              "400/400 视频生成耗时 9,642.9 s（160.7 min，0 重试）。verify_videos 400/400 PASS，eval_all verify-backend 前后 79/79 PASS。",
              "first100 视觉仪器漂移校验 PASS（instrument_drift=False）。Koala 流式日志有 3 处截断，从持久化存储逐字节复核，11/11 产物与 318/318 原始文件 SHA-256 精确吻合。"
            ]
          }
        }
      },
      {
        "id": "C2",
        "slug": "c2_fp32_ft",
        "title": "C2 · FP32 RoPE 适应微调，不完整 2×2 + 零样本",
        "subtitle": "追查默认关闭的 2B 为何让零样本 GeoKPM 下降 2.38 pp，检验能否兼顾 1.465× / 1.368× 的训练提速和跨视角一致性。",
        "status": "H20-3e 实测完成 · Codex 6.3 Ultra 审计 PASS",
        "budget_min": "322 min 推荐 (S=160) / 207 min 兜底 (S=120)",
        "opus_cost_usd": 1.91,
        "opus_thinking_tokens": 81331,
        "core_question": "GeoKPM 下降可能来自权重与计算精度不匹配（H_mismatch）、融合 RMSNorm 改变舍入（D1）、FP32 本身的精度损失（H_intrinsic）或采样噪声。如何分开检验？",
        "key_design": [
          "D1 固定输入与权重，分别运行 FUSE_NORM=0 和 FUSE_NORM=1，检验约 20% 的 Q、K 元素是否会因中间 BF16 舍入变化而翻转。ULP 表示相邻可表示数的间隔。",
          "Arm A 用 FP64 训练，Arm B 用 FP32 训练，各 160 步。实际执行不完整 2×2，对照 A@64、B@32、B@64，有意省略 A@32。@ 后的数值为评测精度。",
          "再加两组不微调的 v47@64、v47@32。在 val90r 中抽取 16 场独立比赛作为 val16，再以 first100 的 8 行作历史锚点。两套标尺各 5 个单元，共 10 个。",
          "用指纹锁逐一核验 1,280 段训练输入。D2 检查教师强制前向的误差与扰动方向，§0 回到对局 2391951 复核历史下降。"
        ],
        "schematic_type": "c2_matrix",
        "live_results": {
          "verdict": "ship_fp32 = False",
          "verdict_tone": "alert",
          "headline_cn": "训练省时省显存，历史对照未过上线门槛",
          "plain_takeaway": "在新评测中，FP32 微调组的几何一致性比 FP64 微调组平均高 5.047 个百分点，但不同比赛间波动很大。回到旧评测，按回合平均又低了 2.4206 个百分点。生产默认保留严格无损的 1.370× 方案，WAN_FP32_ROPE=0。",
          "metrics": [
            {"label":"val16 · C2 按场平均","value":"+5.047 pp","detail":"95% CI [-1.590, +12.179] pp · p=0.1381"},
            {"label":"first100 · C2 按回合平均","value":"-2.4206 pp","detail":"低于 -1.19 pp · 唯一失败的上线条件"},
            {"label":"val16 · C1 零样本差值","value":"+0.845 pp","detail":"95% CI [-6.329, +7.085] pp · p=0.7917"},
            {"label":"稳态训练提速","value":"1.0726×","detail":"4.2839 → 3.9938 s · 57 个去重步"},
            {"label":"峰值分配显存","value":"-12.52 GiB","detail":"116.9756 → 104.4539 GiB"},
            {"label":"50 步推理提速","value":"1.0686×","detail":"13.1705 → 12.325 min/wave"}
          ],
          "tables": [
            {
              "id": "cells",
              "title": "不完整 2×2 + 零样本 · 两套标尺共 10 个单元",
              "headers": ["单元","val16 按场 GeoKPM","val16 按对 GeoKPM","val16 PSNR (dB)","val16 LPIPS","val16 ActionAcc","first100 按对 GeoKPM"],
              "rows": [
                ["v47@64","62.438%","66.318%","15.790","0.4837","96.080%","66.039%"],
                ["v47@32","63.283%","65.939%","15.833","0.4819","96.283%","62.405%"],
                ["A@64","55.568%","57.756%","15.544","0.4899","96.346%","63.183%"],
                ["B@32","60.615%","62.732%","15.458","0.4980","96.630%","60.444%"],
                ["B@64","58.233%","60.310%","15.432","0.4971","96.425%","58.989%"],
                ["GT","95.926%","96.036%","—","—","—","92.485%"]
              ],
              "note": "val16 的 16 场独立对局来自无泄漏 val90r。match-macro 为按场等权，pair-macro 为按视角对等权。first100 仅取 8 行锚点。A@32 有意省略。"
            },
            {
              "id": "paired",
              "title": "val16 · 7 项 GeoKPM 配对差异",
              "headers": ["对比","相减顺序","差值 (pp)","95% CI 下限 (pp)","95% CI 上限 (pp)","p"],
              "rows": [
                ["C1","v47@32 − v47@64","+0.845","-6.329","+7.085","0.7917"],
                ["C2","B@32 − A@64","+5.047","-1.590","+12.179","0.1381"],
                ["C3","B@32 − v47@32","-2.668","-10.358","+4.795","0.4586"],
                ["C4","B@64 − B@32","-2.383","-7.605","+1.922","0.2951"],
                ["C5","B@64 − A@64","+2.665","-4.509","+11.483","0.4850"],
                ["DiD","C2 − C1","+4.202","-4.559","+14.973","0.3868"],
                ["A@64−v47@64","A@64 − v47@64","-6.870","-13.776","+0.198","0.0522"]
              ],
              "note": "n=16，精确 2^16 符号翻转，Studentized Bootstrap 95% CI。C1 的 σ_d=12.551 pp，检验力不足。C2 单侧 95% LB 为 -0.364 pp。A@64 对比 v47@64 的方向与新建 AdamW 重加热假说一致，该假说尚未验证。"
            },
            {
              "id": "guardrails",
              "title": "val16 · B@32 − A@64 的 5 项护栏",
              "headers": ["指标","差值","判定"],
              "rows": [
                ["PSNR","-0.0866 dB","PASS"],
                ["SSIM","-0.00027","PASS"],
                ["LPIPS","+0.00812","PASS · CI 跨 0，p=0.1415"],
                ["ActionAcc","+0.2845 pp","PASS"],
                ["ActionAcc · frame>0","+0.2854 pp","PASS"]
              ],
              "note": "5/5 护栏通过。另报分布指标 FVD，B@32 为 381.42，A@64 为 351.75。"
            },
            {
              "id": "anchor",
              "title": "first100 · 8 行锚点的 C2 差异与上线判定",
              "headers": ["汇总口径","B@32 − A@64","用途"],
              "rows": [
                ["pair-macro · 全帧","-2.739 pp","视角对等权"],
                ["pair-macro · 去第 0 帧","-2.939 pp","视角对等权"],
                ["round-macro · first100_c2_mean","-2.4206 pp","按回合等权，低于 -1.19 pp"]
              ],
              "note": "label = INCONCLUSIVE_UNDERPOWERED_OR_NO_DROP，subtype = underpowered，ship_fp32 = False。学生化 Bootstrap 与 Student-t 判定 100% 一致，interval_disagreement = None。"
            },
            {
              "id": "perf",
              "title": "性能复现 · 同一指标内比较",
              "headers": ["指标","FP64","FP32","提速或显存差值"],
              "rows": [
                ["训练 [Perf] · s","4.2839","3.9938","1.0726×"],
                ["峰值分配 · GiB","116.9756","104.4539","-12.52 GiB"],
                ["推理 · min/wave","13.1705","12.325","1.0686×"],
                ["rank-4 · ms","17,110.64","15,950.33","1.0727×"],
                ["f100 · s","861","805","1.070×"],
                ["val16 · s","1,610","1,520","1.059×"]
              ],
              "note": "训练稳态 [Perf] 为 n=57 个去重步，rank-4 匹配 126..159 步。预留显存差值 -12.34 GiB。推理采用 50 步 paged_plan。"
            },
            {
              "id": "probes",
              "title": "D1 · 归一化融合与 D2 · 教师强制探针",
              "headers": ["探针","指标","实测"],
              "rows": [
                ["D1 · 融合","frac_ne ≤ 1.488e-5","1.23e-5–1.49e-5"],
                ["D1 · 融合","rel_l2 ≤ 3.100e-5","max_ulp ≤ 192"],
                ["D1 · 非融合","frac_ne ≤ 1.060e-5","d1_norm_fusion_is_source = false"],
                ["D2 · |ΔMSE| ≤ 6.85e-6","v47 -3.87e-6","Arm A +6.85e-6 / Arm B +4.20e-6"],
                ["D2 · 方向对齐","mean_rel_dv ≈ 1.01%","|bias_cos| ≤ 6.15e-4"],
                ["D2 · FP64 TF MSE","对比 v47","Arm A +0.001539 / Arm B +0.002080"]
              ],
              "note": "D1 否决约 20% 翻转假说，源码确认融合 Triton 核保留原始 BF16 转换次序。D2 每模式做 24 次教师强制前向，4 段探针上的扰动方向对齐可忽略，但两臂的 FP64 误差均高于 v47。"
            },
            {
              "id": "segments",
              "title": "§0 · 2391951 历史复审，43 行 / 829 对",
              "headers": ["时间段","帧","GeoKPM 变化 (pp)"],
              "rows": [
                ["前段","0–55","-0.555"],
                ["中段","56–110","-5.877"],
                ["后段","111–164","-0.034"]
              ],
              "note": "全段 55.784% → 53.445%（-2.339 pp），约 89.1% 跌幅集中在中段。行聚类检验未达显著，加权 p=0.0935，未加权 p=0.2198，σ_d=6.523 pp。去第 0 帧后 -2.479 pp，p=0.0972。"
            }
          ],
          "caveats": [
            "单种子下，各对比的配对差值标准差 σ_d=8.77–14.88 pp。检验力不足（underpowered），无法确认 FP32 适应能恢复几何一致性。",
            "val16 按场平均、first100 图中按视角对平均，上线检查另按回合平均。三种汇总给每条记录的权重不同。"
          ],
          "provenance": {
            "artifact": "stage_c/c2_fp32_ft/RESULTS_C2.md",
            "sha256_prefix": "0b43df88095b",
            "execution": [
              "Attempt 3 · 单 Pod · 8× H20-3e · Succeeded（code=0），runner 337.87 min，Koala 20,315 s。",
              "17/17 有效性门控 PASS，10/10 推理单元完成。1,280 训练片段指纹锁验证通过，eval_all verify-backend 前后 79/79 PASS。"
            ]
          }
        }
      },
      {
        "id": "C3",
        "slug": "c3_distill",
        "title": "C3 · Self-Forcing / DMD2 少步蒸馏的速度与质量",
        "subtitle": "八卡复现蒸馏训练加速。四步学生的 LPIPS 低于三个四步对照，与 50 步教师的差距仍有不确定性。",
        "status": "H20-3e 实测完成 · Codex 6.3 Ultra 审计 PASS",
        "budget_min": "203.5 min 规划 (硬上限 225 min)",
        "opus_cost_usd": 3.92,
        "opus_thinking_tokens": 113895,
        "core_question": "把生成过程从 50 步压缩到 4 步或 8 步，能保留多少画质？原计划先用 16 步 ODE 预热，再用 DMD2 更新学生 24 次、判别器 72 次。实际 DMD2 分别完成 8 次、24 次更新。",
        "key_design": [
          "原计划在八卡上按 A1 → C1 → C2 → A2 各启一次独立进程。实际跑了 A1 → C1 → A2。这里的 C1、C2 是蒸馏加速档位。CPU 快照档 C2 的 40 GiB 目标未复测。",
          "原设计有 11 个候选组，包括 T50-G5/G1、N8/N4、S4-INIT/MID/FINAL、S8-RN/ODE。N 表示未经蒸馏，S 表示学生，T 表示教师。数字表示生成步数。",
          "先在 32 场独立对局中固定生成步数，比较四步学生与三个对照。再在对齐教师的 12 场中比较速度和质量。八步学生仅作探索，另有 16 场同为八步的配对比较。",
          "拆开看单卡生成、加上 VAE 解码后的用时，以及 4+4 实时流水线的帧率。约 19 FPS 和 4 步 20.4×、8 步 11.3× 均为 Phase 0 预估。"
        ],
        "schematic_type": "c3_frontier",
        "live_results": {
          "verdict": "H1–H3 PASS / degraded",
          "verdict_tone": "caution",
          "headline_cn": "四步生成加速 9.90×–19.80×，与教师的画质差距能否达标仍未确定",
          "plain_takeaway": "同样只画 4 步，训练后的学生画得更接近真值。以未蒸馏的 N4-RN 为起点，它与 50 步 G1 教师之间的感知差异（LPIPS）缩小了约六成。8 次更新发生在训练时，生成一段视频仍只需 4 步。",
          "metrics": [
            {"label": "四步生成 · 单卡 rollout", "value": "9.90× / 19.80×", "detail": "对比 T50-G1 / 冷首块 T50-G5。计入 VAE 解码后为 6.23× / 12.07×。"},
            {"label": "与教师的 LPIPS 差距已缩小", "value": "62.91%", "detail": "95% CI [45.54%, 81.26%]，相对 N4-RN → T50-G1，n=12。"},
            {"label": "同为四步 · H1–H3", "value": "3/3 PASS", "detail": "n=32，p_Holm = 3.00e-6。S4-FINAL 的 LPIPS 为 0.4891，越低越好。"},
            {"label": "H4 · 相对 T50-G1 非劣检验", "value": "inconclusive", "detail": "ΔLPIPS +0.0188 [+0.0082, +0.0305]，上界超过 +0.0258，p_Holm = 0.5293。"},
            {"label": "八卡 30 层 DDP 蒸馏训练", "value": "1.4785×", "detail": "复现单卡 1.505× 的提速，4/4 数值对齐。预留显存减少 13.7%。"},
            {"label": "八卡实时流水线", "value": "13.191 FPS", "detail": "只重复 1 次，能否达到每秒 20 帧仍未确定。"}
          ],
          "tables": [
            {
              "id": "family1",
              "title": "Family 1 · 无泄漏 val60r，32 场独立对局，每臂 128 段视频",
              "headers": ["四步生成", "PSNR dB ↑", "SSIM ↑", "LPIPS ↓", "FID ↓", "FVD ↓", "GeoKPM ↑", "ActionAcc ↑"],
              "rows": [
                ["N4-ODE", "17.13", "0.6019", "0.5200", "74.85", "1033.0", "22.50%", "—"],
                ["N4-RN", "17.31", "0.6034", "0.5193", "76.94", "983.2", "26.11%", "—"],
                ["S4-INIT", "17.52", "0.5982", "0.5026", "63.98", "715.4", "25.40%", "—"],
                ["S4-FINAL", "17.36", "0.5772", "0.4891", "52.01", "493.6", "24.65%", "94.57%"]
              ],
              "note": "N4-ODE 使用 Euler，N4-RN 使用 Renoising。S4-INIT 仅做 ODE 预热，S4-FINAL 取 step000008。S4-FINAL 的 GeoKPM 样本量为 n=30。GeoKPM 和 ActionAcc 护栏全通。表中横线代表未列出该读数。"
            },
            {
              "id": "tests",
              "title": "Family 1 · S4-FINAL 减去同为四步的对照",
              "headers": ["假设", "对照", "ΔLPIPS", "95% CI", "p_Holm", "判定"],
              "rows": [
                ["H1", "S4-INIT", "-0.0135", "[-0.0175, -0.0093]", "3.00e-6", "PASS"],
                ["H2", "N4-RN", "-0.0302", "[-0.0363, -0.0240]", "3.00e-6", "PASS"],
                ["H3", "N4-ODE", "-0.0308", "[-0.0373, -0.0244]", "3.00e-6", "PASS"]
              ],
              "note": "H3 的 GeoKPM 提高 +2.15 pp。LPIPS 是感知差异，负的差值表示画面更接近真值。"
            },
            {
              "id": "family2",
              "title": "Family 2 · 教师对齐队列 n=12，每臂 48 段视频，含八步探索对照",
              "headers": ["生成组", "rollout s", "LPIPS ↓", "FID ↓", "FVD ↓", "GeoKPM ↑", "ActionAcc ↑", "含 VAE s"],
              "rows": [
                ["S4-FINAL", "36.01", "0.5347", "80.10", "805.9", "18.21%", "94.42%", "61.48"],
                ["S4-INIT", "35.55", "0.5462", "—", "—", "—", "—", "—"],
                ["N4-RN", "35.45", "0.5666", "—", "—", "—", "—", "—"],
                ["N4-ODE", "35.44", "0.5619", "—", "—", "—", "—", "—"],
                ["S8-RN", "64.03", "0.5104", "—", "—", "20.19%", "94.46%", "89.50"],
                ["N8-ODE", "63.96", "0.5306", "—", "—", "—", "—", "—"],
                ["N8-RN", "63.77", "0.5396", "—", "—", "—", "—", "—"],
                ["T50-G1", "357.81", "0.5159", "59.49", "495.2", "18.55%", "94.32%", "383.42"],
                ["T50-G5", "714.19", "0.5310", "51.96", "487.8", "16.36%", "—", "739.79"]
              ],
              "note": "T50-G1 用 CFG=1，T50-G5 用冷首块 CFG=5。时间均为单卡实测。作为对照，Family 1 的 S4-FINAL 在 n=32 时 rollout 为 35.62 s，含 VAE 为 61.12 s。"
            },
            {
              "id": "teacher",
              "title": "四步学生对照教师 · 非劣检验与 LPIPS 差距缩小比例",
              "headers": ["比较", "读数", "95% CI", "判定或条件"],
              "rows": [
                ["H4 · S4-FINAL − T50-G1", "ΔLPIPS +0.0188", "[+0.0082, +0.0305]", "inconclusive · p_Holm = 0.5293"],
                ["H5 · 冷首块 T50-G5", "CFG=5", "—", "unavailable_ref_path_unverified"],
                ["N4-RN → T50-G1", "62.91%", "[45.54%, 81.26%]", "预注册基准"],
                ["N4-ODE → T50-G1", "59.12%", "[38.56%, 79.70%]", "另一参照"]
              ],
              "note": "H4 的 5% 非劣门槛为 +0.0258。H5 的 ref_path_check 未通过，冷首块与热锚点在 CFG=5 下 cos=0.5926、rel_l2=0.9003，因此仅保留描述性比较。"
            },
            {
              "id": "exploratory",
              "title": "S8-RN 探索性比较 · 只报告 95% CI",
              "headers": ["队列与生成组", "LPIPS", "FID", "FVD", "GeoKPM", "ΔLPIPS", "95% CI"],
              "rows": [
                ["n=12 · S8-RN", "0.5104", "—", "—", "20.19%", "-0.0054", "[-0.0145, +0.0035]"],
                ["n=12 · T50-G1", "0.5159", "59.49", "495.2", "18.55%", "—", "—"],
                ["n=16 · S8-RN", "0.4935", "54.13", "464.2", "25.90%", "-0.0282", "[-0.0358, -0.0205]"],
                ["n=16 · N8-RN", "0.5216", "75.29", "921.8", "24.47%", "—", "—"]
              ],
              "note": "每组差值均为 S8-RN 减去同队列对照。n=12 的区间跨 0，不能据此认定学生优于教师或达到注册非劣标准。"
            },
            {
              "id": "speed",
              "title": "单卡直接配对加速比 · n=12",
              "headers": ["学生", "对照", "rollout", "95% CI", "含 VAE", "95% CI"],
              "rows": [
                ["S4-FINAL", "T50-G1", "9.90×", "[9.88×, 10.07×]", "6.23×", "[6.19×, 6.26×]"],
                ["S4-FINAL", "T50-G5", "19.80×", "[19.75×, 20.17×]", "12.07×", "[11.94×, 12.12×]"],
                ["S8-RN", "T50-G1", "5.58×", "—", "—", "—"],
                ["S8-RN", "T50-G5", "11.15×", "—", "—", "—"]
              ],
              "note": "单独比较后端，S4-INIT（n=8）相对 SDPA 从 58.91 s 降至 36.13 s，提速 1.63×。八卡 S4-FINAL 以 --realtime --benchmark-only 实测 13.191 FPS，仅 1 次重复，verdict_ge_20fps = inconclusive。"
            },
            {
              "id": "ddp",
              "title": "Part 1 · 8× H20-3e Real-30L DDP 蒸馏 A–B–A",
              "headers": ["指标", "基准", "加速档 C1", "复测 A2", "变化"],
              "rows": [
                ["周期 s · A1 → C1 → A2", "283.364", "191.658", "283.383", "1.4785×"],
                ["峰值分配 GiB", "61.11", "56.62", "—", "-7.3%"],
                ["预留 GiB", "71.88", "62.03", "—", "-13.7%"]
              ],
              "note": "A1 与 A2 漂移 0.0067%，4/4 数值对齐 PASS。保守加速 1.4785×，判定 replicated，复现 Stage 4 单卡 1.505× 的提速。"
            },
            {
              "id": "training",
              "title": "Part 2 · 训练与判别器归因门控",
              "headers": ["环节", "样本或更新", "结果"],
              "rows": [
                ["ODE 预热", "16 个案例 · 2.5 min", "S4-INIT"],
                ["八卡 DDP DMD2", "8 学生步 / 24 判别器步", "256 次 rank 级 rollout · step000008"],
                ["core16 归因", "判别器 MSE 0.1151 / 教师 0.1296", "-11.2% · PASS"],
                ["σ=0.50", "16/16", "判别器全胜"],
                ["σ=0.8333", "16/16", "判别器全胜"]
              ],
              "note": "core16 的 16 段中有 0/16 参与优化。4/16 曾在 step 0–1 通过 --val-csv 记录。"
            }
          ],
          "caveats": [
            "status = degraded。受预算和诊断限制，跳过 C2 CPU_SNAPSHOT=1 和 3 项可选尾项，50 步教师缩至 n=12，DMD2 在 T+186m 截断并保存 step000008。",
            "ref_path_check 失败，H5 = unavailable_ref_path_unverified。冷首块的 19.80× 可用于计时，不能用来证明画质非劣。",
            "S8-RN 仅作探索，未注册非劣检验。与 T50-G1 的 ΔLPIPS 为 -0.0054，95% CI [-0.0145, +0.0035] 跨 0，不报告探索性 p 值。"
          ],
          "provenance": {
            "artifact": "stage_c/c3_distill/RESULTS_C3.md",
            "sha256_prefix": "c20884c7a5f2",
            "execution": [
              "单个 8× H20-3e Pod，exitCode=0。命令用时 12,589 s（209.8 min），runner 209.5 min。",
              "93/93 摘要锁（92 个仓库文件 + 1 份 val60r CSV）、79/79 verify-backend、9/9 哨兵校验均 PASS。",
              "浅层探查 compatible_v47_student = null，找到 0 份兼容的现成学生权重。"
            ]
          }
        }
      },
      {
        "id": "C4A",
        "slug": "c4a_warm_mem",
        "title": "C4A · 暖启动 HierDeltaMem 能记多久？",
        "subtitle": "18 个遗忘参数全部开始更新。两次尝试中，记忆读出在第 20 步都没有越过噪声底。",
        "status": "H20-3e 实测完成 · Codex 6.3 Ultra 审计 PASS",
        "budget_min": "245.8 min 标称 (含重试 261.4 min)",
        "opus_cost_usd": 3.94,
        "opus_thinking_tokens": 124607,
        "core_question": "原设置的 LR × S = 0.0024，未能推动门控更新。若让记忆更早发挥作用，第 2 段画面能否更接近真值，表现为 LPIPS 降低？",
        "key_design": [
          "主干学习率设为 3e-5，记忆矩阵设为 3e-4（ε=1e-10），18 个标量与偏置设为 1e-3（wd=0，ε=1e-10）。",
          "将 gamma_init 从 -4.0 调到 -2.0。此时 γ=0.119，半衰期 5.5 块，隔 8 块还能保留 36%，可跨过 7 块的注意力窗口，避开原设置的 1.37× 振幅外推。",
          "先跑 Arm 2。第 20 步用收益统计量 t_B、噪声底 F(20) = 0.2680 和激活门槛 T(20) = 0.3563 检查激活，允许调整一次学习率后重试。",
          "先在 OpenCS2 探测连续窗口，再转到 UE5 5592_v1 的 56 场对局。原计划通过门控后在至少 12 场独立对局的连续 321 帧上比较第 2 段 LPIPS，并把记忆输出置零，检验改善是否依赖记忆。这一步未执行。"
        ],
        "schematic_type": "c4a_retention",
        "live_results": {
          "verdict": "under_activated",
          "verdict_tone": "caution",
          "headline_cn": "遗忘参数动了，记忆读出仍低于噪声底",
          "plain_takeaway": "模型已经能调整自己忘得多快，方向却是忘得更快。即使把学习率降到三分之一，读出的信号仍弱到无法和随机波动区分。实验按预案停在第 20 步，省下约 3 小时的八卡算力。",
          "metrics": [
            {"label": "暖启动 · γ 解冻", "value": "18/18", "detail": "FP32 和 BF16 均移动 ≥ 0.002。Step-0 的 max_abs_diff = 0.0。"},
            {"label": "低于噪声底的读出", "value": "12/12", "detail": "重试后 N_o = 0.2290，N_q = 0.2538，均低于 0.2680。"},
            {"label": "重试 · 一阶预裁剪保留收益", "value": "t_B = -1.3528", "detail": "低于 +1.833，诊断退出码 45。未进入长程评测。"}
          ],
          "tables": [
            {
              "id": "attempts",
              "title": "Step-20 · 两次激活检查，42 潜帧，w=21，38.92–38.95 s/step",
              "headers": ["尝试", "lr_matrix", "t_B 与判据", "状态", "退出码", "RMS o / q", "平均 Δgamma_raw", "定向"],
              "rows": [
                ["Attempt 0", "3e-4", "-3.5133 ≤ -1.833", "unstable", "43", "0.001360 / 0.001506", "+0.00777", "13/18"],
                ["Attempt 1", "1e-4", "-1.3528 < +1.833", "under_activated", "45", "0.000458 / 0.000508", "+0.00636", "3/18"]
              ],
              "note": "首次不稳定，自动降低矩阵学习率重试。学习率降低 3×，读出均方根（RMS）同步缩小约 2.97×，与噪声主导或弱相干更新一致。重试的裁剪耦合极低，median_rho_sq = 0.000721 ≪ 0.25。"
            },
            {
              "id": "norms",
              "title": "各层读出范数 · 0 和 1 分别代表首次与重试",
              "headers": ["层", "0 · N_o", "0 · N_q", "1 · N_o", "1 · N_q"],
              "rows": [
                ["blocks.12", "0.2365", "0.2539", "0.2386", "0.2589"],
                ["blocks.13", "0.2359", "0.2563", "0.2340", "0.2551"],
                ["blocks.14", "0.2279", "0.2519", "0.2335", "0.2571"],
                ["blocks.15", "0.2255", "0.2568", "0.2179", "0.2561"],
                ["blocks.16", "0.2147", "0.2468", "0.2186", "0.2472"],
                ["blocks.17", "0.2187", "0.2402", "0.2308", "0.2484"],
                ["Pooled", "0.2267", "0.2511", "0.2290", "0.2538"]
              ],
              "note": "每次的 12 个读出均为 inert，全部低于布朗随机游走噪声底 F(20) = 0.2680，激活门槛为 T(20) = 0.3563。Pooled 是汇总值。"
            },
            {
              "id": "gamma",
              "title": "18 个 gamma_*_raw 的变化量 · 两次均全部为正",
              "headers": ["层", "0 · global", "0 · local", "0 · priv", "1 · global", "1 · local", "1 · priv"],
              "rows": [
                ["blocks.12", "+0.00694", "+0.00732", "+0.01043", "+0.00716", "+0.00683", "+0.00613"],
                ["blocks.13", "+0.00808", "+0.00830", "+0.00484", "+0.00672", "+0.00506", "+0.00485"],
                ["blocks.14", "+0.00460", "+0.00853", "+0.00817", "+0.00507", "+0.01188", "+0.00638"],
                ["blocks.15", "+0.00910", "+0.00750", "+0.00877", "+0.00516", "+0.00757", "+0.00494"],
                ["blocks.16", "+0.00550", "+0.00850", "+0.00827", "+0.00652", "+0.00487", "+0.00530"],
                ["blocks.17", "+0.00555", "+0.00897", "+0.01049", "+0.00688", "+0.00680", "+0.00634"]
              ],
              "note": "18/18 个导出的 BF16 值与在线 FP32 截断后精确吻合。显式衰减率上升，纯衰减半衰期由 5.46 块缩短至 5.40–5.44 块（FP32）或 5.38–5.42 块（BF16）。"
            },
            {
              "id": "domain",
              "title": "领域锁定、真值标定与零初始化",
              "headers": ["项目", "实测", "核验"],
              "rows": [
                ["Rung 1 · OpenCS2", "180 s 内检查 80/81 场，仅 1 场有 2 行连续链", "审计 61/61 训练 CSV，排除 21 场。即使计入剩余候选也 ≤ 2 < 6，eligible = False。"],
                ["Rung 2 · UE5 5592_v1", "val_5592_v1.csv 共有 280 行 / 56 场", "训练、验证、测试重叠为 0。64 次 4 字段 10P 分组往返，0 差异。"],
                ["训练与留出", "5,032 个训练 P4 组，1,009 个独立回合", "12/12 条 R=2 连续 321f（81 潜帧）行，16 场 MSE 对局，覆盖 7/7 UE5 场景。"],
                ["GT · GeoKPM", "90.45% @57.62° vs 48.18% @73.74°", "+42.27 pp，中位 Sampson 0.351 px，geokpm_calibrated = True。"],
                ["5 键 CS2 IDM", "56.79%（0.5679 < 0.60）", "action_calibrated = False，ood_diagnostic。"],
                ["Step-0", "132/132 键，18/18 gamma_raw == -2.0", "12/12 读出精确为零，max_abs_diff = 0.0。"]
              ]
            }
          ],
          "caveats": [
            "按预案跳过 Arm 1、S=120、留出 MSE 和 R=2 闭环 rollout。没有第二段画质数据，无法判断长程记忆能否改善生成。",
            "UE5 的 ue_victorianstreet 仅 1 场，pre-v1 step6750.ckpt 早期谱系未存档。CS2 动作识别器在 UE5 上未通过标定，仅作域外诊断。"
          ],
          "provenance": {
            "artifact": "stage_c/c4a_warm_mem/RESULTS_C4A.md",
            "sha256_prefix": "860d0a8b4f5e",
            "execution": [
              "Attempt 2 · 单 Pod，8× H20-3e，Succeeded（code=0）。命令 4,179 s（69.65 min），runner 69.28 min。",
              "20/20 锁与 79/79 verify-backend PASS，5/5 哨兵逐字节吻合。",
              "内部激活门控的 status = under_activated，action = diagnostic_exit_without_arm1，exit_code = 45。"
            ]
          }
        }
      },
      {
        "id": "C4B",
        "slug": "c4b_p10_adapt",
        "title": "C4B · 十人同时出现时，微调能改善几何吗？",
        "subtitle": "对照 64 步十人适应和四人微调，用 8 场独立比赛评估 SfM 与最后一段的 GeoKPM。",
        "status": "H20-3e 实测完成 · Codex 6.3 Ultra 审计 PASS",
        "budget_min": "232 min 规划 (硬上限 255 min)",
        "opus_cost_usd": 1.62,
        "opus_thinking_tokens": 65276,
        "core_question": "v47 已见过全部 10 个顶点。单场诊断中，调整 Log-N 后仍有 68–77% 的视频无法完成 SfM。若用 10 人同时出现的窗口微调 64 步，重建成功率能提高吗？",
        "key_design": [
          "同一组时间窗设三组对照。Zero-shot 使用 v47，P10-adapt 训练 64 步（P=10、G=4、Hub=26），P4-control 训练 64 步（P=4、G=2、Hub=16）。",
          "排除 first100 和 2391951，选取跨地图的 8 场独立比赛，每组 80 段视频。用精确双侧配对符号翻转检验，最小 Holm p=0.0156。",
          "十人适应须同时胜过零样本和四人对照。两项主要指标为 42 帧 SfM 注册率（门槛 +20 pp）和 Period-3 GeoKPM（门槛 +5 pp）。",
          "用 10 步线性热身缓和新建 AdamW 时 5.7× 的初始能量冲击。CPU 预审 5,100 项文件，将结果写入 C4B_DOMAIN_LOCK.json。"
        ],
        "schematic_type": "c4b_causal",
        "live_results": {
          "verdict": "NO_EFFECT_OR_REGRESSION",
          "verdict_tone": "alert",
          "headline_cn": "十人微调未通过两项主检验，但训练到第 64 步仍有进展",
          "plain_takeaway": "让模型自己接着生成，十人微调没能可靠地提高重建成功率或最后一段的几何一致性。给它真实的历史画面作提示，预测误差却持续下降，并在每场都低于四人对照。训练量可能还不够。",
          "metrics": [
            {"label": "主终点 1 · SfM 有效率", "value": "30.00%", "detail": "比零样本低 3.75 pp，95% CI [-19.19, +11.69] pp，p_Holm = 1.0。"},
            {"label": "主终点 2 · 末段 GeoKPM", "value": "10.37%", "detail": "按场配对 +0.151 pp，95% CI [-3.224, +3.527] pp，p_Holm = 1.0。"},
            {"label": "DOSE_LIMITED = True", "value": "8/8 场 · 14/14 块", "detail": "教师强制误差均低于四人对照。后半程保留前半程降幅的 83.0%。"}
          ],
          "tables": [
            {
              "id": "arms",
              "title": "OpenCS2 P10 · 三组生成结果与真值（GT）",
              "headers": ["组别", "SfM 有效", "计数", "GeoKPM P3", "PSNR dB ↑", "LPIPS ↓", "FVD ↓", "动作平衡准确率"],
              "rows": [
                ["gt", "81.25%", "65/80", "12.71%", "—", "—", "—", "—"],
                ["zero_shot", "33.75%", "27/80", "9.75%", "16.124", "0.4943", "347.95", "63.70%"],
                ["p10_adapt", "30.00%", "24/80", "10.37%", "15.976", "0.5055", "358.96", "62.89%"],
                ["p4_control", "30.00%", "24/80", "9.45%", "15.182", "0.5293", "400.34", "—"]
              ],
              "note": "SfM 使用 --players 10，GT 通过 ≥ 80% 门槛。p4_control 相对 zero_shot 退化，PSNR -0.942 dB，LPIPS +0.0349，FVD +15.06%。"
            },
            {
              "id": "effects",
              "title": "确证性主终点 · p10_adapt 减各对照，单位 pp",
              "headers": ["终点", "对照", "配对差", "95% CI", "p", "p_Holm", "判定"],
              "rows": [
                ["SfM", "zero_shot", "-3.75", "[-19.19, +11.69]", "0.71875", "1.0", "FAIL"],
                ["SfM", "p4_control", "0.00", "[-10.95, +10.95]", "1.0", "1.0", "FAIL"],
                ["GeoKPM P3", "zero_shot", "+0.151", "[-3.224, +3.527]", "0.92188", "1.0", "FAIL"],
                ["GeoKPM P3", "p4_control", "+0.774", "[-1.411, +2.960]", "0.42969", "1.0", "FAIL"]
              ],
              "note": "判定为 confirmatory · NO_EFFECT_OR_REGRESSION。GeoKPM 按场配对后求均值，不能直接相减汇总百分数。"
            },
            {
              "id": "guardrails",
              "title": "画质与动作护栏 · p10_adapt 相对 zero_shot，3/4 PASS",
              "headers": ["指标", "差值", "门槛", "判定"],
              "rows": [
                ["PSNR", "-0.1481 dB", "≥ -0.30 dB", "PASS"],
                ["FVD", "+3.16%", "≤ +10%", "PASS"],
                ["23 键 IDM 平衡准确率", "按场配对 -0.6445 pp", "≥ -2.0 pp", "PASS"],
                ["LPIPS", "+0.01116", "≤ +0.010", "FAIL · 超出 0.00116"]
              ]
            },
            {
              "id": "probes",
              "title": "8 组留出教师强制探针 · MSE 越低越好",
              "headers": ["探针", "zero_shot", "p10_adapt · 32 步", "p10_adapt · 64 步", "p4_control · 64 步"],
              "rows": [
                ["P10", "0.279527", "0.278755", "0.278114", "0.281244"],
                ["P4 遗忘", "0.274055", "—", "0.273087", "—"]
              ],
              "note": "十人适应后半程保留 83.0% 的降幅，DOSE_LIMITED = True。四人对照的 P10 TF MSE 增加 0.001717。P4 留出探针在 8/8 场更低，Δ = -0.000968，4P 闭环 rollout 未跑。"
            },
            {
              "id": "mechanism",
              "title": "十人适应相对四人对照的 P10 TF MSE 与 Log-N 诊断",
              "headers": ["比较", "结果", "补充"],
              "rows": [
                ["按场配对", "Δ = -0.003130，8/8 场更低", "95% CI [-0.003782, -0.002478]"],
                ["按时间块", "14/14 块更低，末块优势扩大至 2.89×", "block 0 的 -0.001858 → block 13 的 -0.005372"],
                ["分角色 Log-N", "-0.000027，前后一致，作用极微", "13,440 次钩子调用，max_scale = 1.052632"]
              ]
            },
            {
              "id": "camera",
              "title": "共同有效样本 n=16 · 真值组其中 15/16 有效",
              "headers": ["组别", "RotErr · rad (42f sum)", "TransErr", "CamMC"],
              "rows": [
                ["gt", "0.2922", "4.015", "4.161"],
                ["zero_shot", "1.2132", "12.837", "13.299"],
                ["p10_adapt", "1.9678", "11.385", "12.550"],
                ["p4_control", "2.7642", "17.216", "18.544"]
              ]
            },
            {
              "id": "periods",
              "title": "GeoKPM · 四时段共视衰减",
              "headers": ["组别", "P0", "P1", "P2", "P3", "报告的 P3 − P0"],
              "rows": [
                ["gt", "20.65%", "18.04%", "15.93%", "12.71%", "—"],
                ["zero_shot", "17.76%", "12.60%", "11.59%", "9.75%", "-8.02 pp"],
                ["p10_adapt", "16.36%", "11.77%", "10.43%", "10.37%", "-5.99 pp"],
                ["p4_control", "16.64%", "10.68%", "10.83%", "9.45%", "-7.19 pp"]
              ],
              "note": "Period-3 覆盖第 141–164 帧，采样第 144、152、160 帧。报告的差值保留原精度，不从展示用的舍入值反算。"
            },
            {
              "id": "training",
              "title": "Stage A 无损训练器 · Ulysses-SP=4",
              "headers": ["核验", "实测", "对照"],
              "rows": [
                ["每步时间", "P10 51.282 s/step，P4 17.989 s/step", "P10 比 Stage A 基准 53.61 s/step 快 4.3%"],
                ["FP32 主权重", "1,504/1,504 更新（100.0%）", "frozen_max_abs_diff = 0.0"],
                ["BF16 导出", "0/300 单位范数权重变动", "1,204/1,204 非范数权重变动，验证半 ULP 陷阱"]
              ],
              "note": "WAN_FSDP2=1 WAN_ULYSSES_SP=4 WAN_FAST_SPARSE_ATTN=1 WAN_FP32_ROPE=0"
            }
          ],
          "caveats": [
            "两个主终点均未通过检验。四项护栏通过三项，LPIPS 增加 0.01116，超过允许的 +0.010。",
            "教师强制依赖真实历史。剂量受限信号无法证明延长训练会改善闭环生成。未测四人闭环，无法排除四人生成能力下降。",
            "四人对照退化与新建 AdamW 重加热假说一致，原因仍未验证。"
          ],
          "provenance": {
            "artifact": "stage_c/c4b_p10_adapt/RESULTS_C4B.md",
            "sha256_prefix": "989b917cac17",
            "execution": [
              "Attempt 4 · 单 Pod，8× H20-3e，Succeeded（code=0）。runner 13,851 s（230.85 min），命令 13,875 s，Koala 13,893 s。",
              "11/11 完整性门控 PASS，79/79 verify-backend PASS，320/320 SfM 网格，0 基础设施错误，0 活跃 Pod。",
              "主域 OpenCS2 P10，fallback_triggered = False。8/8 场独立无重叠对局跨 5 张地图。de_anubis、de_mirage、de_overpass 各 2 场，de_dust2、de_inferno 各 1 场。",
              "与 61/61 训练 CSV 及 first100 的重叠为 0。5,705 个精确对齐训练窗，3,744 个通过视锥及相机门控的 GeoKPM 对（去第 0 帧，视场角 73.74°）。"
            ]
          }
        }
      }
    ]
  },
  "audits": {
    "contracts": [
      {
        "name": "私有仓只读边界",
        "metric": "git status clean @ 7a8878b",
        "status": "PASS",
        "detail": "Stage B 与 Stage C 全程只读封存版本 7a8878b。仪表盘构建保持仓库只读，零公开推送，零 S3/OSS 代码自动上传。"
      },
      {
        "name": "Package Lock 封包完整性",
        "metric": "1,306 files · 4 modules",
        "status": "PASS",
        "detail": "verify_package.py PASS。check_workspace.py 14 实验 / 19 导航文档全部通过"
      },
      {
        "name": "UE5 数据协议与锁清单",
        "metric": "54 / 54 locked deps",
        "status": "PASS",
        "detail": "ue5_dataset/ue.py check PASS。严禁使用 dataset/train.csv，全部锁定 split_5592_v1 / split_5717_v1"
      },
      {
        "name": "冻结评测后端 (evaluation/)",
        "metric": "79 / 79 bundled files",
        "status": "PASS",
        "detail": "634 文件总清单 SHA256 861bc7cf... 零篡改。eval_all verify-backend 前后双检 rc=0"
      },
      {
        "name": "Stage A 算子与 AST 不变性",
        "metric": "9/9 Triton · 357/357 CPU/Gloo",
        "status": "PASS",
        "detail": "train() AST 与 2459222 逐字节一致。默认 OFF 下 24/24 输出与 177/177 梯度逐字节一致"
      },
      {
        "name": "集群清理与零孤儿 Pod",
        "metric": "0 active H20 pods",
        "status": "PASS",
        "detail": "Stage C 五项 H20 作业均已清理，集群活跃 H20 Pod 为 0。阶段产物已持久化归档并离线校验。"
      }
    ],
    "commit_ledger": [
      {
        "sha": "b4ce86c",
        "scope": "Stage 1 (N0)",
        "summary": "Opt-in 无损 N0 训练与推理开关 (Multics_exp + distill/)"
      },
      {
        "sha": "c7efbb7",
        "scope": "P2/P3 + HierDeltaMem",
        "summary": "修复 clean-context/causal-forcing/simplex 缺陷，新增 opt-in HierDeltaMem"
      },
      {
        "sha": "31c8bd8",
        "scope": "Tier B3 (Distill)",
        "summary": "Self-Forcing 1.505× 加速 / -41.9% VRAM，0.066σ Gate 3，54/54 GPU pytest"
      },
      {
        "sha": "251e5c6",
        "scope": "Tier B1 (Train)",
        "summary": "Stage-2 训练 1.107× P4 / 74× BlockMask / 1.48× 异步存盘，0.0109σ Gate 3"
      },
      {
        "sha": "0628282",
        "scope": "Tier B2 (Infer)",
        "summary": "50 步推理 1.75–1.76× E2E / -9.71 GiB VRAM，first100 400 视频 eval_all 全通"
      },
      {
        "sha": "386d2e6",
        "scope": "Tier B Seal",
        "summary": "151/151 H20-3e 回归 + Codex 6.3 Ultra 合并审计 PASS 后封包"
      },
      {
        "sha": "9168ee1",
        "scope": "Upstream Docs",
        "summary": "合入 UE7B 5717_v1 数据协议、UE5 Batch-1 4P/6P/10P 权重与 OSS 路由"
      },
      {
        "sha": "2459222",
        "scope": "Merge Seal",
        "summary": "--no-ff 洁净合入上游并重封 package.lock.json (1,299 文件)"
      },
      {
        "sha": "f75f37d",
        "scope": "Stage A · 2A",
        "summary": "Opt-in FSDP2 + Ulysses 序列并行 (WAN_FSDP2, WAN_ULYSSES_SP)"
      },
      {
        "sha": "fd0fbc6",
        "scope": "Stage A · 2B",
        "summary": "Opt-in 融合 RMSNorm(3072) + FP32 RoPE (WAN_FP32_ROPE) 接入 2A"
      },
      {
        "sha": "31cdcb1",
        "scope": "Stage A · 2C",
        "summary": "Opt-in 64×64 Triton 块稀疏 FA2 (WAN_FAST_SPARSE_ATTN) + 2A+2B+2C 叠加"
      },
      {
        "sha": "bd76f6b",
        "scope": "Stage A Audit",
        "summary": "闭环 5 轮 Codex 6.3 Ultra 审计，仅改动 Multics_exp/ 14 文件，357/357 测试通过"
      },
      {
        "sha": "7a8878b",
        "scope": "Stage A HEAD",
        "summary": "重封 1,306 文件 package.lock.json 并推送至私有 origin/main"
      }
    ],
    "model_provenance": [
      {
        "role": "零基础交互解读与科研可视化",
        "model": "GPT 6.3 Astra Ultra",
        "scope": "离线站点架构、交互实验、SVG 图表与阅读体验",
        "verdict": "初版",
        "artifact": "dashboard/astra63_provenance.json"
      },
      {
        "role": "Stage A 跨家族代码与合入审计",
        "model": "Codex 6.3 Ultra",
        "scope": "5 轮审计 (2459222..bd76f6b)",
        "verdict": "PASS",
        "artifact": "logs/tierb_plus/stage_a_merge/codex_audit.json"
      },
      {
        "role": "Stage B 结果交叉核验 (Part 1 · 3A + 3C + Repo)",
        "model": "Codex 6.3 Ultra",
        "scope": "2 轮独立核验 · 10.24M in / 50.6k out tokens · 0 数值偏差",
        "verdict": "PASS",
        "artifact": "stage_b/results_audit_3a_3c.json"
      },
      {
        "role": "Stage B 结果交叉核验 (Part 2 · 3B + Cleanup + Repo)",
        "model": "Codex 6.3 Ultra",
        "scope": "2 轮独立核验 · 7.13M in / 41.9k out tokens · 487/487 全匹配",
        "verdict": "PASS",
        "artifact": "stage_b/results_audit_3b.json"
      },
      {
        "role": "Stage B 实验设计与 Stage C 五轨 Phase 0 设计",
        "model": "Claude Opus 5.6 Max",
        "scope": "C1 ($1.78) · C2 ($1.91) · C3 ($3.92) · C4A ($3.94) · C4B ($1.62) · 零拒答",
        "verdict": "SUCCEEDED",
        "artifact": "stage_c/*/c*_design.json"
      },
      {
        "role": "Stage C · C1 独立结果审计",
        "model": "Codex 6.3 Ultra",
        "scope": "val90r 与相机验收 · 逐数核验",
        "verdict": "PASS",
        "artifact": "stage_c/c1_val90r/results_audit.md",
        "report": "stage_c/c1_val90r/RESULTS_C1.md",
        "sha256_prefix": "b937b6a0b708"
      },
      {
        "role": "Stage C · C2 独立结果审计",
        "model": "Codex 6.3 Ultra",
        "scope": "FP32 RoPE 适配 · 逐数核验",
        "verdict": "PASS",
        "artifact": "stage_c/c2_fp32_ft/results_audit.md",
        "report": "stage_c/c2_fp32_ft/RESULTS_C2.md",
        "sha256_prefix": "0b43df88095b"
      },
      {
        "role": "Stage C · C3 独立结果审计",
        "model": "Codex 6.3 Ultra",
        "scope": "少步蒸馏与吞吐 · 逐数核验",
        "verdict": "PASS",
        "artifact": "stage_c/c3_distill/results_audit.md",
        "report": "stage_c/c3_distill/RESULTS_C3.md",
        "sha256_prefix": "c20884c7a5f2"
      },
      {
        "role": "Stage C · C4A 独立结果审计",
        "model": "Codex 6.3 Ultra",
        "scope": "暖启动激活门控 · 逐数核验",
        "verdict": "PASS",
        "artifact": "stage_c/c4a_warm_mem/results_audit.md",
        "report": "stage_c/c4a_warm_mem/RESULTS_C4A.md",
        "sha256_prefix": "860d0a8b4f5e"
      },
      {
        "role": "Stage C · C4B 独立结果审计",
        "model": "Codex 6.3 Ultra",
        "scope": "OpenCS2 P10 三臂对照 · 逐数核验",
        "verdict": "PASS",
        "artifact": "stage_c/c4b_p10_adapt/results_audit.md",
        "report": "stage_c/c4b_p10_adapt/RESULTS_C4B.md",
        "sha256_prefix": "989b917cac17"
      },
      {
        "role": "Stage C 仪表盘更新",
        "model": "GPT 6.3 Astra Ultra",
        "scope": "五轨实测数据、交互图表与证据边界。更新记录由外部脚本生成。",
        "verdict": "本版",
        "artifact": "dashboard/astra63_stagec_update_provenance.json"
      }
    ]
  },
  "glossary": {
    "world": {
      "name": "World Model（世界模型）",
      "intuition": "想象你刚迈进门，身边的朋友应该能在自己的画面里同时看到你。",
      "role": "Multics 根据每位玩家的初始画面、键鼠动作和相机位姿，一起预测 4 人或 10 人接下来看到的画面。",
      "detail": "模型从同步视频里学习动作和画面变化之间的关系。单个视角看起来真实，仍可能与同伴看到的方位或时刻冲突，因此要单独评测跨视角几何。"
    },
    "dit": {
      "name": "DiT（扩散 Transformer）",
      "intuition": "像一个修图小组，每轮先交换线索，再把带噪的草图修得清楚一点。",
      "role": "Multics 使用 30 层 Wan2.2-5B DiT。每个去噪步都用这些层处理压缩画面、位置和动作，标准推理执行 50 步。",
      "detail": "Transformer 把一小片画面写成一个向量，称为 token。注意力让每个 token 带着问题 Q 去匹配其他 token 的线索 K，再按相关程度汇总内容 V。层数是一次预测的深度，步数是反复预测的次数。"
    },
    "vae": {
      "name": "VAE 潜空间压缩（变分自编码器）",
      "intuition": "先把厚厚的连环画压成一叠速记卡，改完卡片后再还原画面。",
      "role": "Wan2.2 VAE 把每人的 165 帧、352×640 像素视频表示为 42 个潜帧，每个潜帧有 22×40 个位置和 48 个通道。",
      "detail": "编码器把视频变成紧凑的数字表示，称为潜变量。这个表示所在的空间叫潜空间。DiT 在这里去噪，解码器再把它还原成像素。生成时模型只获得初始画面和控制条件，后续真值画面用于训练或评测。"
    },
    "forcing": {
      "name": "Diffusion Forcing（扩散强迫）",
      "intuition": "给故事的前后段加上不同厚度的雾，让模型看着较清楚的前文续写模糊的后文。",
      "role": "Multics 按时间块处理潜帧，让后续预测借助已有上下文。真实前缀和模型自己生成的前缀，能给出很不一样的长程表现。",
      "detail": "扩散训练让模型学习从噪声中恢复信号。不同时间块可以使用不同的噪声强度，配合因果掩码，较早的块不能偷看将来的内容。若推理时早期画面已有偏差，后面的块可能继续放大它。"
    },
    "simplex": {
      "name": "Simplex-RoPE（单纯形旋转位置编码）",
      "intuition": "给每位玩家一枚平等的身份标记，避免编号相邻的人天然显得更亲近。",
      "role": "v47 训练时从 10 个顶点中随机分配玩家身份，已经见过全部单个顶点。十人同时出现仍会改变玩家之间交换信息的方式。",
      "detail": "RoPE 用旋转把位置信息写进注意力的 Q 和 K。正单纯形的任意两个不同顶点在高维空间中等距。把它画成平面多边形只为方便选点，屏幕上的弦长无法表示真实距离。"
    },
    "hub": {
      "name": "Flexible Grouping & Hub Tokens（动态分层分组）",
      "intuition": "先在小组内交流，再派代表向全体转达重点。",
      "role": "每组有 5 个局部 Hub，另有 6 个全局 Hub。四人分两组，共 16 个通信令牌，十人分四组，共 26 个。",
      "detail": "Hub 是模型可以读写的汇总向量。不同层级的 Hub 在局部与全局之间传递上下文，让跨玩家信息共享不必依赖所有画面片段两两直接通信。"
    },
    "sparse": {
      "name": "Block-Sparse Attention（块稀疏注意力）",
      "intuition": "只打开课表里确实有课的教室，整间空教室就不用开灯。",
      "role": "时间因果关系、局部窗口和分组决定哪些 token 可以交流。整块都不可见时，GPU 可以跳过这一块。",
      "detail": "注意力矩阵的一行对应一个查询，一列对应一条候选线索。掩码标出允许参与的格子。只要一个瓦片里有需要的格子，硬件就可能连带处理一些无效位置。瓦片越贴合可见区域，边缘浪费越少。"
    },
    "fsdp": {
      "name": "FSDP2（全分片数据并行 v2）",
      "intuition": "一套很重的教材分给几个人保管，上课时再凑齐当前章节。",
      "role": "Track 2A 让多个 GPU 分担模型参数、梯度和优化器状态，给十人长序列留出更多显存。",
      "detail": "训练需要权重、记录修改方向的梯度，以及帮助更新权重的优化器状态。分片后各卡只常驻一部分，计算时通过通信临时收集所需参数。它与分担长序列激活的 Ulysses-SP 互补。"
    },
    "sp": {
      "name": "Ulysses-SP（序列并行）",
      "intuition": "四个人平时各读四分之一的书，讨论时每人换成通读全书、只回答一类问题。",
      "role": "SP=4 将长序列分给四张 GPU。注意力计算前，四卡交换数据，每张卡能看到完整序列，负责 24 个注意力头中的 6 个。",
      "detail": "这种交换叫 All-to-All。注意力算完再交换回来，继续按序列分工。它改变每张卡保管的内容与计算布局，同时保留每个头原本能看到的信息。"
    },
    "triton": {
      "name": "Triton FA2（64×64 自定义算子）",
      "intuition": "用更小的方砖铺不规则地面，边角需要裁掉的部分就少了。",
      "role": "Track 2C 用 Triton 编写 64×64 块稀疏 FlashAttention-2 算子。P10-w21 的内核耗时从 516.81 ms 降到 225.78 ms。",
      "detail": "Triton 是编写 GPU 计算程序的工具。FA2 分块读取数据，边算边更新归一化结果，减少完整注意力矩阵的读写。算子加速只覆盖它自己的运行时间，整步训练还包括其他层、通信和更新。"
    },
    "rope": {
      "name": "RoPE FP64 vs FP32 与融合 RMSNorm",
      "intuition": "同一道算术题，中途先四舍五入和最后再取整，答案可能略有不同。",
      "role": "可选 2B 把均方根归一化和位置旋转放进同一算子。v47 直接切换后，GeoKPM 下降 2.38 pp，触发 CAND_TOL_WARN，默认 WAN_FP32_ROPE=0。",
      "detail": "RMSNorm 调整向量的整体尺度，RoPE 再按位置旋转向量。FP64、FP32 和 BF16 能保留的有效数字不同。C2 发现融合算子保留了 BF16 转换顺序。微调后仍有一项上线条件未通过，主因尚未确定。"
    },
    "geo": {
      "name": "GeoKPM（LoFTR 对极几何匹配）",
      "intuition": "两个视角都看见同一扇窗时，检查它在两张图里的位置能否对应起来。",
      "role": "LoFTR 在同步视角里寻找可能属于同一物体的点对。评测用小于 10 px 的几何误差门槛判断匹配，比例越高通常越好。",
      "detail": "点的位置必须符合两台相机的相对姿态和镜头参数。即便图像完全真实，镜头参数填错也会错判。比较 GeoKPM 时须核对相机校准、可见区域筛选和样本平均方式。"
    },
    "sampson": {
      "name": "Sampson Error（桑普森对极误差）",
      "intuition": "只看一张图还不知道地标有多远，但可以推算它在另一张图里应该落在哪条线上。",
      "role": "UE5 真值视频换回正确的相机内参后，误差中位数从 15.47 px 降到 0.523 px。这里沿用评测报告的像素口径。",
      "detail": "第一张图上的一点对应一条空间射线，它投到第二张图上通常是一条对极线。Sampson 误差用两张图上几何约束的变化率，近似衡量需要把匹配位置修正多少。图中单边点线距离只帮助理解方向。"
    },
    "fov": {
      "name": "Camera vFOV（相机垂直视场角）",
      "intuition": "站在原地换成更广的镜头，同一画面就能装进更多天空和地面。",
      "role": "UE5 视频的真实垂直视场角为 57.6216°。误用 CS2 的 73.74° 会改变几何评测使用的焦距。",
      "detail": "在针孔相机模型下，画面高为 H 像素时，垂直焦距为 H / [2 tan(vFOV / 2)]。画面高度固定，视场角越大，焦距越短。同一个像素反推出来的空间方向也随之改变。"
    },
    "sfm": {
      "name": "SfM / COLMAP / GLOMAP（运动恢复结构）",
      "intuition": "追踪墙角在连续照片里如何移动，就能同时推断拍摄者走过的路线和墙角的位置。",
      "role": "相机评测用 COLMAP 与 GLOMAP 从视频中恢复相机轨迹，再与参考轨迹对照。先看轨迹能否重建，再看成功样本的误差。",
      "detail": "SfM 利用多张图像里的对应点估计相机位置、朝向和场景结构。画面模糊、纹理不足或几何不一致都可能导致注册失败。只比较重建成功的样本会遗漏大量困难案例。"
    },
    "rot": {
      "name": "RotErr · rad (42 帧累计弧度)",
      "intuition": "每帧都记下相机朝向偏了多少，再把 42 次偏差加起来。",
      "role": "相机旋转误差越低越好。单位为 rad (42 帧累计弧度)，也写作 rad (42f sum)。比较时要注明采用哪些可重建视频。",
      "detail": "共同有效口径只比较各组都成功恢复轨迹的视频。最坏值填补口径还会给失败样本计入惩罚。按视频平均与先按回合再平均也会改变权重，因此须同时查看有效率和汇总方式。"
    },
    "idm": {
      "name": "CS-IDM（反向动力学动作评测）",
      "intuition": "把操作录像给另一位观察者看，请他猜玩家刚才按了哪个键。",
      "role": "独立的逆动力学模型从画面变化反推按键，再与输入动作核对，检验玩家能否控制生成视频。",
      "detail": "某个按键很少被按下时，总猜没按也可能有很高的普通准确率。平衡准确率会照顾两种状态。迁移到 UE5 前需要先在真值视频上校准，否则无法区分生成错误和动作识别错误。"
    },
    "distill": {
      "name": "DMD2 / Self-Forcing（少步蒸馏）",
      "intuition": "让学生用更少的步骤完成老师的工作，还要练习接着自己写过的内容继续往下写。",
      "role": "Tier B3 加速蒸馏训练。C3 的 4 步学生单卡生成提速 9.90×–19.80×，相对 50 步 G1 教师的非劣检验仍未定。8 步学生仅供探索。",
      "detail": "DMD2 用分布匹配训练学生，让它生成的样本整体接近教师。Self-Forcing 让模型在训练时也接触自己生成的历史。蒸馏训练周期缩短与部署时生成帧率提高是两项独立问题。"
    },
    "memory": {
      "name": "HierDeltaMem（层次增量记忆）",
      "intuition": "画面离开短期视野前，先把重要变化写进一本随身笔记。",
      "role": "N4 的第三组加入记忆模块，尝试在局部注意力窗口之外保留线索。80 步后 18 个门控参数都停在 -4.000。",
      "detail": "门控控制每次写入多少新信息，以及保留多少旧信息。C4A 暖启动后 18 个标量都发生变化，但 12 个读出仍低于噪声底。实验按预案停机，未验证长视频上的实际收益。"
    },
    "split": {
      "name": "Data Leakage & Match-Disjoint Split（防数据泄漏划分）",
      "intuition": "考试要整套换题，只换练习题的截图仍可能让人凭记忆答对。",
      "role": "3A 发现旧评测集 first100 与训练集共享对局 2391949。新的 val90r 和嵌套的 val60r 按整场比赛排除训练重叠。",
      "detail": "同场比赛里的回合、片段和不同玩家视角可能共享路线与事件。划分时按比赛编号整体隔离，分析时也要区分独立比赛数和视频条数。一场比赛抽出再多片段，独立比赛数仍然为一。"
    }
  }
};
