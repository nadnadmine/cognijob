import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { signAccessToken } from "../lib/jwt.js";

const mockSelect = vi.fn();
const mockInsert = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();
const mockTransaction = vi.fn();

vi.mock("../db/index.js", async () => {
  const actual = await vi.importActual<typeof import("../db/index.js")>("../db/index.js");
  return {
    ...actual,
    db: {
      select: mockSelect,
      insert: mockInsert,
      update: mockUpdate,
      delete: mockDelete,
      transaction: mockTransaction
    }
  };
});

vi.mock("../lib/notification.service.js", () => ({
  createNotification: vi.fn().mockResolvedValue(null)
}));

const { app } = await import("../app.js");

const seekerToken = signAccessToken({
  userId: "aaaa0000-0000-4000-8000-000000000001",
  email: "seeker@example.com",
  role: "job_seeker"
});

const recruiterToken = signAccessToken({
  userId: "bbbb0000-0000-4000-8000-000000000002",
  email: "recruiter@example.com",
  role: "recruiter"
});

describe("Audit Fixes Integration Tests (Security, Anonymity & Routes)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("serves health check under /api/health for single-repo Vercel routing", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("rejects existing-company recruiter registration when inviteCode is missing (400)", async () => {
    const res = await request(app)
      .post("/auth/register/recruiter")
      .send({
        firstName: "Evil",
        lastName: "Actor",
        email: "evil@example.com",
        password: "Password123",
        companyMode: "existing",
        existingCompanyId: "11111111-1111-4111-8111-111111111111"
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("blocks PATCH /applications/:id/reveal-identity when status is still submitted (400)", async () => {
    const appId = "dddd0000-0000-4000-8000-000000000001";
    mockSelect.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({
        innerJoin: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([
            {
              applicationId: appId,
              jobId: "cccc0000-0000-4000-8000-000000000001",
              userId: "aaaa0000-0000-4000-8000-000000000001",
              recruiterStatus: "submitted",
              isIdentityRevealed: false,
              jobTitle: "Backend Engineer",
              companyId: "11111111-1111-4111-8111-111111111111"
            }
          ])
        })
      })
    });

    const res = await request(app)
      .patch(`/applications/${appId}/reveal-identity`)
      .set("Authorization", `Bearer ${seekerToken}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("allows PATCH /applications/:id/reveal-identity when status is next_stage (200)", async () => {
    const appId = "dddd0000-0000-4000-8000-000000000002";
    mockSelect
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue([
              {
                applicationId: appId,
                jobId: "cccc0000-0000-4000-8000-000000000001",
                userId: "aaaa0000-0000-4000-8000-000000000001",
                recruiterStatus: "next_stage",
                isIdentityRevealed: false,
                jobTitle: "Backend Engineer",
                companyId: "11111111-1111-4111-8111-111111111111"
              }
            ])
          })
        })
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([
            { userId: "bbbb0000-0000-4000-8000-000000000002" }
          ])
        })
      });

    mockUpdate.mockReturnValueOnce({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([
            {
              applicationId: appId,
              isIdentityRevealed: true,
              identityRevealedAt: new Date()
            }
          ])
        })
      })
    });

    const res = await request(app)
      .patch(`/applications/${appId}/reveal-identity`)
      .set("Authorization", `Bearer ${seekerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isIdentityRevealed).toBe(true);
  });

  it("masks job seeker senderName in GET /conversations/:id when anonymous & not revealed", async () => {
    const convId = "eeee0000-0000-4000-8000-000000000001";
    const appId = "dddd0000-0000-4000-8000-000000000009";
    const seekerId = "aaaa0000-0000-4000-8000-000000000001";
    const recruiterId = "bbbb0000-0000-4000-8000-000000000002";

    mockSelect
      // ensureConversationAccess
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            innerJoin: vi.fn().mockReturnValue({
              where: vi.fn().mockResolvedValue([
                {
                  conversationId: convId,
                  applicationId: appId,
                  jobId: "cccc0000-0000-4000-8000-000000000001",
                  jobSeekerId: seekerId,
                  recruiterId,
                  companyId: "11111111-1111-4111-8111-111111111111",
                  jobTitle: "Backend Engineer",
                  isAnonymous: true,
                  isIdentityRevealed: false,
                  lastMessageAt: null,
                  lastMessagePreview: null,
                  unreadBySeeker: 0,
                  unreadByRecruiter: 0,
                  createdAt: new Date()
                }
              ])
            })
          })
        })
      })
      // rawMessages
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          leftJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              orderBy: vi.fn().mockReturnValue({
                limit: vi.fn().mockReturnValue({
                  offset: vi.fn().mockResolvedValue([
                    {
                      messageId: "ffff0000-0000-4000-8000-000000000001",
                      senderId: seekerId,
                      senderName: "Rayanka Secret Real Name",
                      body: "Halo, saya tertarik dengan posisi ini.",
                      isRead: false,
                      createdAt: new Date()
                    }
                  ])
                })
              })
            })
          })
        })
      })
      // total count
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([{ total: 1 }])
        })
      });

    const res = await request(app)
      .get(`/conversations/${convId}`)
      .set("Authorization", `Bearer ${recruiterToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.messages).toHaveLength(1);
    expect(res.body.data.messages[0].senderName).toBe("Kandidat #DDDD00");
    expect(res.body.data.messages[0].senderName).not.toContain("Rayanka");
    expect(res.body.data.conversation.jobSeekerId).toBeNull();
  });
});
