import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // CoreText feature routers
  cases: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const { getAllCases, getCasesForUser } = await import("./db");
      // Admins see all cases, others see only assigned cases
      if (ctx.user.role === 'admin') {
        return await getAllCases();
      }
      return await getCasesForUser(ctx.user.id);
    }),
    
    getById: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('id' in val)) {
          throw new Error('Invalid input: expected object with id');
        }
        return val as { id: number };
      })
      .query(async ({ input }) => {
        const { getCaseById } = await import("./db");
        return await getCaseById(input.id);
      }),
    
    create: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null) {
          throw new Error('Invalid input');
        }
        return val as {
          firstName: string;
          lastName: string;
          isEstate?: boolean;
          caseNumber?: string;
          batesPrefix: string;
        };
      })
      .mutation(async ({ input, ctx }) => {
        const { createCase, initializeDefaultCategories } = await import("./db");
        
        // Format client name
        const clientName = input.isEstate
          ? `Estate of ${input.firstName} ${input.lastName}`
          : `${input.lastName}, ${input.firstName}`;
        
        // Create the case
        const result = await createCase({
          clientName,
          firstName: input.firstName,
          lastName: input.lastName,
          isEstate: input.isEstate ? 1 : 0,
          caseNumber: input.caseNumber,
          batesPrefix: input.batesPrefix,
          currentBatesNumber: 1,
          status: 'active',
          createdBy: ctx.user.id,
        });
        
        const caseId = Number((result as any).insertId || (result as any)[0]?.insertId || 1);
        
        // Initialize default document categories
        await initializeDefaultCategories(caseId);
        
        // Assign creator to case
        const { assignUserToCase } = await import("./db");
        await assignUserToCase({
          caseId,
          userId: ctx.user.id,
          role: 'lead_attorney',
        });
        
        return { success: true, caseId };
      }),
  }),
  
  documents: router({
    list: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('caseId' in val)) {
          throw new Error('Invalid input: expected object with caseId');
        }
        return val as { caseId: number };
      })
      .query(async ({ input }) => {
        const { getDocumentsForCase } = await import("./db");
        return await getDocumentsForCase(input.caseId);
      }),
  }),
  
  categories: router({
    list: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('caseId' in val)) {
          throw new Error('Invalid input: expected object with caseId');
        }
        return val as { caseId: number };
      })
      .query(async ({ input }) => {
        const { getCategoriesForCase } = await import("./db");
        return await getCategoriesForCase(input.caseId);
      }),
    
    create: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null) {
          throw new Error('Invalid input');
        }
        return val as {
          caseId: number;
          categoryNumber: string;
          categoryName: string;
        };
      })
      .mutation(async ({ input }) => {
        const { createDocumentCategory } = await import("./db");
        return await createDocumentCategory({
          caseId: input.caseId,
          categoryNumber: input.categoryNumber,
          categoryName: input.categoryName,
          isDefault: 0,
          isApproved: 1,
        });
      }),
  }),
  
  settings: router({
    get: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('key' in val)) {
          throw new Error('Invalid input: expected object with key');
        }
        return val as { key: string };
      })
      .query(async ({ input, ctx }) => {
        // Only admins can view settings
        if (ctx.user.role !== 'admin') {
          throw new Error('Unauthorized');
        }
        const { getSystemSetting } = await import("./db");
        const setting = await getSystemSetting(input.key);
        // Don't return encrypted values
        if (setting && setting.isEncrypted) {
          return { ...setting, settingValue: setting.settingValue ? '***' : null };
        }
        return setting;
      }),
    
    set: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null) {
          throw new Error('Invalid input');
        }
        return val as {
          key: string;
          value: string;
          isEncrypted?: boolean;
        };
      })
      .mutation(async ({ input, ctx }) => {
        // Only admins can modify settings
        if (ctx.user.role !== 'admin') {
          throw new Error('Unauthorized');
        }
        const { setSystemSetting } = await import("./db");
        await setSystemSetting(input.key, input.value, input.isEncrypted || false, ctx.user.id);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
