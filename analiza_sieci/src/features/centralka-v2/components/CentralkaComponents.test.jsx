import { describe, expect, it, vi, afterEach, beforeEach } from "vitest";
import { render, screen, fireEvent, within, cleanup, waitFor, act } from "@testing-library/react";
import { CallList, ClientOverview } from "./CallList.jsx";
import { CallFilters } from "./CallFilters.jsx";
import { CallDetails } from "./CallDetails.jsx";
import { TranscriptEditor } from "./TranscriptEditor.jsx";
import { AnalysisView } from "./AnalysisView.jsx";
import { CrmProposalView } from "./CrmProposalView.jsx";
import { ConflictResolver } from "./ConflictResolver.jsx";
import { CrmApplyResult } from "./CrmApplyResult.jsx";
import { filterCalls, EMPTY_FILTERS } from "../model/filterCalls.js";
import { directionLabel, fieldLabel, crmWriteLabel } from "../model/labels.js";
import { CENTRALKA_V2_BASE } from "../api/centralkaV2Api.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const sampleCall = {
  msisdn: "48600100200",
  crmName: "Anna Kowalska",
  recordingId: "recording-123",
  latestRecordingId: "recording-123",
  timestamp: "2026-09-06T10:00:00Z",
  direction: "MO",
  durationSeconds: 180,
  hasTranscript: false,
  hasAnalysis: false,
  transcriptStatus: "pending",
  analysisStatus: "pending",
  crmStatus: "none",
  outcome: "",
};

describe("Centralka UI labels", () => {
  it("does not expose MO/MT/TX shortcuts", () => {
    expect(directionLabel("MO")).toBe("Wychodząca");
    expect(directionLabel("MT")).toBe("Przychodząca");
    expect(directionLabel("MO")).not.toMatch(/MO|MT|TX/);
  });

  it("maps CRM write statuses to Polish", () => {
    expect(crmWriteLabel("applied")).toBe("Zapisano na podstawie rozmowy");
    expect(crmWriteLabel("applied_manual_override")).toMatch(/ręcznej decyzji/i);
    expect(crmWriteLabel("conflict_oldValue")).toMatch(/nie nadpisano/i);
  });

  it("uses human field labels", () => {
    expect(fieldLabel("city")).toBe("Miasto");
  });

  it("uses only v2 API path", () => {
    expect(CENTRALKA_V2_BASE).toMatch(/\/api\/v2\/centralka$/);
  });
});

describe("filters", () => {
  it("filters by query name and direction", () => {
    const calls = [
      sampleCall,
      { ...sampleCall, msisdn: "48111", crmName: "Jan Nowak", direction: "MT", recordingId: "r2" },
    ];
    expect(filterCalls(calls, { ...EMPTY_FILTERS, q: "anna" })).toHaveLength(1);
    expect(filterCalls(calls, { ...EMPTY_FILTERS, direction: "MT" })[0].crmName).toBe("Jan Nowak");
  });

  it("matches 9-digit phone search against 48… msisdn", () => {
    const calls = [
      {
        msisdn: "48785201265",
        recordingId: "r1",
        timestamp: "2026-08-15T10:00:00",
        crmName: "Test",
      },
    ];
    expect(
      filterCalls(calls, {
        ...EMPTY_FILTERS,
        q: "785201265",
        from: "2026-06-07",
        to: "2026-09-07",
      })
    ).toHaveLength(1);
  });

  it("renders filter controls", () => {
    const onChange = vi.fn();
    render(
      <CallFilters
        filters={EMPTY_FILTERS}
        onChange={onChange}
        onSubmit={() => {}}
        onClear={() => {}}
        busy={false}
      />
    );
    // Collapsed by default — open panel first.
    expect(screen.queryByPlaceholderText(/Numer, imię/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Filtry/i }));
    expect(screen.getByPlaceholderText(/Numer, imię/i)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/Numer, imię/i), { target: { value: "600" } });
    expect(onChange).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Filtruj" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Wyczyść" })).toBeInTheDocument();
  });

  it("starts collapsed and can toggle open", () => {
    render(
      <CallFilters
        filters={EMPTY_FILTERS}
        onChange={() => {}}
        onSubmit={() => {}}
        onClear={() => {}}
        busy={false}
      />
    );
    const toggle = screen.getByRole("button", { name: /Filtry/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: /Ukryj filtry/i })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
  });
});

describe("call list and empty state", () => {
  it("renders client cards and opens client on click", () => {
    const onSelectClient = vi.fn();
    render(
      <CallList
        calls={[sampleCall, { ...sampleCall, recordingId: "recording-999", timestamp: "2026-09-05T10:00:00Z" }]}
        focusClient={null}
        onSelectClient={onSelectClient}
        loading={false}
        mobileHide
      />
    );
    expect(screen.getByText("Anna Kowalska")).toBeInTheDocument();
    expect(screen.getByText("48600100200")).toBeInTheDocument();
    expect(screen.getByText(/2 rozmowy/i)).toBeInTheDocument();
    expect(screen.queryByText(/\bMO\b/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Anna Kowalska"));
    expect(onSelectClient).toHaveBeenCalled();
    expect(onSelectClient.mock.calls[0][0].msisdn).toBe("48600100200");
    expect(onSelectClient.mock.calls[0][0].callCount).toBe(2);
  });

  it("shows Nieznany klient without name", () => {
    render(
      <CallList
        calls={[{ ...sampleCall, crmName: "" }]}
        focusClient={null}
        onSelectClient={() => {}}
        loading={false}
      />
    );
    expect(screen.getByText("Nieznany klient")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Dodaj$/i })).toBeInTheDocument();
    expect(screen.getByText("Brak w CRM")).toBeInTheDocument();
  });

  it("shows empty details state", () => {
    render(
      <CallDetails
        selected={null}
        callMeta={null}
        item={null}
        onBack={() => {}}
        onTranscribe={() => {}}
        onAnalyze={() => {}}
        onSaveSpeakers={() => {}}
        onApprove={() => {}}
        onReject={() => {}}
        onResolve={() => {}}
        onApplyCrm={() => {}}
        applyResult={null}
        busy={false}
        busyStage=""
        compareMode={false}
        legacySkipped={0}
        mobileListHidden={false}
      />
    );
    expect(screen.getByText(/Wybierz rozmowę z listy/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Zastosuj/i })).not.toBeInTheDocument();
  });

  it("client overview lists conversations before opening one", () => {
    const onOpenCall = vi.fn();
    const client = {
      msisdn: "48600100200",
      crmName: "Anna Kowalska",
      callCount: 2,
      pendingTx: 1,
      hasLegacy: false,
      calls: [
        sampleCall,
        {
          ...sampleCall,
          recordingId: "r2",
          hasTranscript: true,
          transcriptStatus: "completed",
          hasAnalysis: true,
          analysisStatus: "completed",
          customerPriorityLabels: ["bezpieczeństwo"],
          clientColor: { color: "zielony", label: "romantyk" },
        },
      ],
    };
    render(
      <ClientOverview
        client={client}
        calls={client.calls}
        onOpenCall={onOpenCall}
        onBack={() => {}}
        onTranscribeAll={() => {}}
        busy={false}
        busyStage=""
        mobileListHidden={false}
      />
    );
    expect(screen.getByText(/Wszystkie rozmowy tego numeru/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Wróć do Leadów \(Anna Kowalska\)/i })).toHaveAttribute(
      "href",
      expect.stringContaining("page=leads")
    );
    expect(screen.getByRole("button", { name: /Transkrybuj wszystkie/i })).toBeInTheDocument();
    expect(screen.getByText("bezpieczeństwo")).toBeInTheDocument();
    expect(screen.getByText(/zielony \(romantyk\)/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button").find((b) => /Wychodząca/i.test(b.textContent || "")));
    expect(onOpenCall).toHaveBeenCalled();
  });
});

describe("details tabs and actions", () => {
  const baseProps = {
    selected: sampleCall,
    callMeta: sampleCall,
    onBack: () => {},
    onSaveSpeakers: () => {},
    onApprove: () => {},
    onReject: () => {},
    onResolve: () => {},
    onApplyCrm: () => {},
    applyResult: null,
    busy: false,
    busyStage: "",
    compareMode: false,
    legacySkipped: 0,
    mobileListHidden: false,
  };

  it("hides transcribe and shows excluded badge when txExcluded", () => {
    render(
      <CallDetails
        {...baseProps}
        selected={{ ...baseProps.selected, txExcluded: true }}
        item={{ recordingId: "recording-123", transcription: { status: "pending", text: "", dialogue: [] } }}
        onTranscribe={() => {}}
        onTranscribeAll={() => {}}
        onToggleTxExcluded={() => {}}
        onAnalyze={() => {}}
      />
    );
    expect(screen.getByText(/Wykluczony z TX/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Przywróć do TX/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Transkrybuj i przeanalizuj/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Transkrybuj wszystkie/i })).not.toBeInTheDocument();
  });

  it("shows transcribe-all for number when handler provided", () => {
    const onTranscribeAll = vi.fn();
    render(
      <CallDetails
        {...baseProps}
        item={{ recordingId: "recording-123", transcription: { status: "pending", text: "", dialogue: [] } }}
        onTranscribe={() => {}}
        onTranscribeAll={onTranscribeAll}
        pendingForNumber={1}
        onAnalyze={() => {}}
      />
    );
    const btn = screen.getByRole("button", { name: /Transkrybuj wszystkie dla numeru \(1\)/i });
    expect(btn).toBeInTheDocument();
    fireEvent.click(btn);
    expect(onTranscribeAll).toHaveBeenCalled();
  });

  it("shows transcribe action without transcript and switches tabs", () => {
    const onTranscribe = vi.fn();
    render(
      <CallDetails
        {...baseProps}
        item={{ recordingId: "recording-123", transcription: { status: "pending", text: "", dialogue: [] } }}
        onTranscribe={onTranscribe}
        onAnalyze={() => {}}
      />
    );
    expect(screen.getByRole("button", { name: /Transkrybuj i przeanalizuj/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Transkrybuj i przeanalizuj/i }));
    expect(onTranscribe).toHaveBeenCalled();
    expect(screen.getByRole("tab", { name: "Nagranie" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Techniczne" }));
    expect(screen.getByText(/Szczegóły techniczne/i)).toBeInTheDocument();
    expect(screen.queryByText(/MIGRATION_BETA/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Centralka V2/i)).not.toBeInTheDocument();
  });

  it("blocks actions while busy and keeps stage text", () => {
    render(
      <CallDetails
        {...baseProps}
        item={{ recordingId: "recording-123", transcription: { status: "pending", text: "", dialogue: [] } }}
        onTranscribe={() => {}}
        onAnalyze={() => {}}
        busy
        busyStage="Transkrypcja i analiza…"
      />
    );
    expect(screen.getByRole("button", { name: /Transkrypcja i analiza/i })).toBeDisabled();
  });

  it("shows analyze again when analysis exists", () => {
    render(
      <CallDetails
        {...baseProps}
        item={{
          recordingId: "recording-123",
          transcription: { status: "completed", text: "Hello", dialogue: [{ id: "t1", speaker: "ja", text: "Hello" }] },
          analysis: { status: "completed", result: { confirmedFacts: [] } },
          crmProposal: { fieldChanges: [] },
        }}
        onTranscribe={() => {}}
        onAnalyze={() => {}}
      />
    );
    expect(screen.getByRole("button", { name: /Analizuj ponownie/i })).toBeInTheDocument();
  });

  it("shows mobile back button", () => {
    const onBack = vi.fn();
    render(
      <CallDetails
        {...baseProps}
        item={null}
        onBack={onBack}
        onTranscribe={() => {}}
        onAnalyze={() => {}}
        mobileListHidden
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /Wróć do rozmów/i }));
    expect(onBack).toHaveBeenCalled();
  });
});

describe("transcript speaker edits", () => {
  it("enables save only after change", () => {
    const onSave = vi.fn();
    const { container } = render(
      <TranscriptEditor
        item={{
          transcription: {
            status: "completed",
            text: "Hello",
            dialogue: [{ id: "turn-1", index: 0, speaker: "ja", text: "Hello" }],
          },
        }}
        onSaveSpeakers={onSave}
        busy={false}
      />
    );
    const saveBtn = within(container).getByRole("button", { name: /Zapisz korekty mówców/i });
    expect(saveBtn).toBeDisabled();
    fireEvent.change(within(container).getByRole("combobox"), { target: { value: "klient" } });
    expect(saveBtn).not.toBeDisabled();
    fireEvent.click(saveBtn);
    expect(onSave).toHaveBeenCalledWith([
      { index: 0, segmentIndex: 1, speaker: "klient" },
    ]);
  });
});

describe("analysis evidence and conflicts", () => {
  it("shows outcome, summary and evidence indexes", () => {
    const onJump = vi.fn();
    const { container } = render(
      <AnalysisView
        analysisStatus="completed"
        onJumpToSegment={onJump}
        analysis={{
          summary: "Follow-up — klient z Gliwic.",
          outcome: {
            value: "FOLLOW_UP",
            conversionSuccess: false,
            sellerEvidenceIndexes: [],
            customerEvidenceIndexes: [3],
          },
          crmFacts: [],
          customerNeeds: [],
          agreements: [
            { type: "callback", summary: "oddzwonić 2026-09-12", sellerEvidenceIndexes: [], customerEvidenceIndexes: [3] },
          ],
          commercialData: { offeredPrice: null, appointment: null },
        }}
      />
    );
    expect(container.textContent).toContain("Gliwic");
    expect(container.textContent).toContain("Follow-up");
    fireEvent.click(within(container).getAllByRole("button", { name: "#3" })[0]);
    expect(onJump).toHaveBeenCalledWith(3);
  });

  it("resolves conflict after confirm dialog", async () => {
    const onResolve = vi.fn();
    const { container } = render(
      <ConflictResolver
        conflicts={[{ field: "dateContactCustomer", values: ["2026-09-10", "2026-09-12"] }]}
        onResolve={onResolve}
        busy={false}
      />
    );
    fireEvent.click(within(container).getByRole("button", { name: /2026-09-12/ }));
    expect(onResolve).not.toHaveBeenCalled();
    expect(within(container).getByText(/ręczna decyzja operatora/i)).toBeInTheDocument();
    fireEvent.click(within(container).getByRole("button", { name: /^Rozwiąż ręcznie$/i }));
    await waitFor(() =>
      expect(onResolve).toHaveBeenCalledWith("dateContactCustomer", "2026-09-12", {
        manualReason: "ręczne rozwiązanie konfliktu",
      })
    );
  });

  it("can reject a conflict without choosing a value", () => {
    const onRejectConflict = vi.fn();
    const { container } = render(
      <ConflictResolver
        conflicts={[{ field: "streetBuildingNumber", values: ["10A", "10W"] }]}
        onResolve={() => {}}
        onRejectConflict={onRejectConflict}
        busy={false}
      />
    );
    fireEvent.click(within(container).getByRole("button", { name: /Odrzuć konflikt/i }));
    expect(onRejectConflict).toHaveBeenCalledWith("streetBuildingNumber");
  });
});

describe("conversationSummary", () => {
  it("renders summary text before CRM proposals", () => {
    const { container } = render(
      <CrmProposalView
        conversationSummary={
          "Klient chce przegląd domu ok. 180 m².\nUstalono wizytę 22 września o 9:00."
        }
        proposal={{
          fieldChanges: [
            {
              field: "city",
              oldValue: null,
              proposedValue: "Gliwice",
              status: "confirmed",
              decision: "pending",
              writable: true,
              evidence: [{ dialogueIndex: 0, speaker: "klient", text: "Gliwice" }],
            },
          ],
          conflictingFacts: [],
        }}
        onApprove={() => {}}
        onReject={() => {}}
        busy={false}
      />
    );
    expect(container.textContent).toContain("Podsumowanie rozmowy");
    expect(container.textContent).toContain("Klient chce przegląd");
    expect(container.textContent).toContain("Miasto");
    expect(container.textContent).toContain("Komentarz");
    expect(container.querySelector('[data-testid="append-summary-point-0"]')).toBeTruthy();
  });

  it("arrow appends summary point into comment draft", async () => {
    const onEditValue = vi.fn(async () => {});
    const { container } = render(
      <CrmProposalView
        conversationSummary={"Podsumowanie testowe rozmowy.\nDrugi punkt."}
        proposal={{
          fieldChanges: [
            {
              field: "comments",
              oldValue: "stary komentarz",
              proposedValue: "",
              status: "unknown",
              decision: "pending",
              writable: false,
              evidence: [],
            },
          ],
          conflictingFacts: [],
        }}
        onApprove={() => {}}
        onReject={() => {}}
        onEditValue={onEditValue}
        busy={false}
      />
    );
    const btn = container.querySelector('[data-testid="append-summary-point-0"]');
    expect(btn).toBeTruthy();
    await act(async () => {
      btn.click();
    });
    expect(onEditValue).toHaveBeenCalled();
    expect(String(onEditValue.mock.calls[0][0])).toBe("comments");
    expect(String(onEditValue.mock.calls[0][1])).toContain("stary komentarz");
    expect(String(onEditValue.mock.calls[0][1])).toContain("Podsumowanie testowe");
  });

  it("missing summary does not crash CallDetails (legacy analysis)", () => {
    const { container } = render(
      <CallDetails
        selected={{ msisdn: "48600100200", recordingId: "rec-1" }}
        callMeta={{ msisdn: "48600100200", crmName: "Test" }}
        item={{
          recordingId: "rec-1",
          transcription: { text: "cześć", dialogue: [] },
          analysis: {
            status: "completed",
            result: {
              summary: "",
              outcome: { value: "BOOKED" },
              crmFacts: [],
              customerNeeds: [],
              agreements: [],
            },
          },
          crmProposal: { fieldChanges: [] },
        }}
        onBack={() => {}}
        busy={false}
      />
    );
    expect(container.textContent).toContain("Podsumowanie rozmowy");
    expect(container.textContent).toContain("Brak podsumowania — uruchom analizę ponownie.");
  });
});

describe("CRM proposals", () => {
  it("shows Potwierdzone w rozmowie for transcript-backed fields", () => {
    const { container } = render(
      <CrmProposalView
        proposal={{
          fieldChanges: [
            {
              field: "city",
              oldValue: "Pszczyna",
              proposedValue: "Gliwice",
              status: "confirmed",
              decision: "pending",
              writable: true,
              evidence: [{ dialogueIndex: 8, speaker: "klient", text: "Gliwice" }],
            },
          ],
          conflictingFacts: [],
        }}
        onApprove={() => {}}
        onReject={() => {}}
        onResolve={() => {}}
        onApplyCrm={() => {}}
        applyResult={null}
        busy={false}
        compareMode={false}
      />
    );
    expect(within(container).getByText("Potwierdzone w rozmowie")).toBeTruthy();
    expect(within(container).getByRole("button", { name: /^Zatwierdź$/i })).toBeTruthy();
  });

  it("shows Rozwiąż ręcznie for conflicting proposal fields", () => {
    const onResolve = vi.fn();
    const { container } = render(
      <CrmProposalView
        proposal={{
          fieldChanges: [
            {
              field: "selectedHasPhotovoltaics",
              oldValue: "Fotowoltaika",
              proposedValue: "Fotowoltaika",
              status: "conflicting",
              requiresHumanDecision: true,
              decision: "pending",
              evidence: [],
            },
          ],
          conflictingFacts: [],
        }}
        onApprove={() => {}}
        onReject={() => {}}
        onResolve={onResolve}
        onApplyCrm={() => {}}
        applyResult={null}
        busy={false}
        compareMode={false}
      />
    );
    expect(within(container).getByText("Wymaga wyboru wartości")).toBeTruthy();
    expect(within(container).getByTestId("resolve-manual-selectedHasPhotovoltaics")).toBeTruthy();
    expect(within(container).queryByTestId("approve-manual-selectedHasPhotovoltaics")).not.toBeInTheDocument();
  });

  it("marks empty CRM fields as new and shows lack of confirmation without evidence", () => {
    const { container } = render(
      <CrmProposalView
        proposal={{
          fieldChanges: [
            {
              field: "selectednumberofsquaremetersofthebuilding",
              oldValue: null,
              proposedValue: "do 200 m2",
              status: "unknown",
              decision: "pending",
              writable: false,
              evidence: [],
            },
          ],
          conflictingFacts: [],
        }}
        onApprove={() => {}}
        onReject={() => {}}
        onResolve={() => {}}
        onApplyCrm={() => {}}
        applyResult={null}
        busy={false}
        compareMode={false}
      />
    );
    expect(container.querySelector(".cv2-proposal--new")).toBeTruthy();
    expect(within(container).getByText("Nowe")).toBeTruthy();
    expect(within(container).getByText("brak")).toBeTruthy();
    expect(within(container).getByText("Brak potwierdzenia w rozmowie")).toBeTruthy();
    expect(within(container).getByRole("button", { name: /Zatwierdź ręcznie/i })).toBeTruthy();
  });

  it("transcript approve does not apply CRM", async () => {
    const onApprove = vi.fn();
    const onApplyCrm = vi.fn();
    const { container } = render(
      <CrmProposalView
        proposal={{
          fieldChanges: [
            {
              field: "city",
              oldValue: "Pszczyna",
              proposedValue: "Gliwice",
              status: "confirmed",
              decision: "pending",
              writable: true,
              evidence: [{ dialogueIndex: 1, speaker: "klient", text: "Gliwice" }],
            },
          ],
          conflictingFacts: [],
        }}
        onApprove={onApprove}
        onReject={() => {}}
        onResolve={() => {}}
        onApplyCrm={onApplyCrm}
        applyResult={null}
        busy={false}
        compareMode={false}
      />
    );
    fireEvent.click(within(container).getByTestId("approve-transcript-city"));
    await waitFor(() => expect(onApprove).toHaveBeenCalled());
    expect(onApplyCrm).not.toHaveBeenCalled();
    expect(within(container).queryByRole("button", { name: /Zastosuj zatwierdzone/i })).not.toBeInTheDocument();
  });

  it("opens and cancels manual approve dialog", () => {
    const onApprove = vi.fn();
    const { container } = render(
      <CrmProposalView
        proposal={{
          fieldChanges: [
            {
              field: "city",
              oldValue: null,
              proposedValue: "Gliwice",
              status: "unknown",
              decision: "pending",
              evidence: [],
            },
          ],
          conflictingFacts: [],
        }}
        onApprove={onApprove}
        onReject={() => {}}
        onResolve={() => {}}
        onApplyCrm={() => {}}
        applyResult={null}
        busy={false}
        compareMode={false}
      />
    );
    fireEvent.click(within(container).getByRole("button", { name: /Zatwierdź ręcznie/i }));
    const dialog = within(container).getByRole("dialog", { name: /Ręczne zatwierdzenie/i });
    expect(within(dialog).getByText(/nie została jednoznacznie potwierdzona/i)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: /^Anuluj$/i }));
    expect(onApprove).not.toHaveBeenCalled();
  });

  it("confirms manual override with reason", async () => {
    const onApprove = vi.fn();
    const { container } = render(
      <CrmProposalView
        proposal={{
          fieldChanges: [
            {
              field: "city",
              oldValue: null,
              proposedValue: "Gliwice",
              status: "unknown",
              decision: "pending",
              evidence: [],
            },
          ],
          conflictingFacts: [],
        }}
        onApprove={onApprove}
        onReject={() => {}}
        onResolve={() => {}}
        onApplyCrm={() => {}}
        applyResult={null}
        busy={false}
        compareMode={false}
      />
    );
    fireEvent.click(within(container).getByRole("button", { name: /Zatwierdź ręcznie/i }));
    const dialog = within(container).getByRole("dialog", { name: /Ręczne zatwierdzenie/i });
    const reason = within(dialog).getByLabelText(/Powód/i);
    fireEvent.change(reason, { target: { value: "ustalono poza rozmową" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /^Potwierdź wartość ręczną$/i }));
    await waitFor(() =>
      expect(onApprove).toHaveBeenCalledWith("city", "Gliwice", {
        approvalMode: "manual_override",
        manualReason: "ustalono poza rozmową",
      })
    );
  });

  it("requires non-empty reason for manual override", () => {
    const onApprove = vi.fn();
    const { container } = render(
      <CrmProposalView
        proposal={{
          fieldChanges: [
            {
              field: "city",
              oldValue: null,
              proposedValue: "Gliwice",
              status: "unknown",
              decision: "pending",
              evidence: [],
            },
          ],
          conflictingFacts: [],
        }}
        onApprove={onApprove}
        onReject={() => {}}
        onResolve={() => {}}
        onApplyCrm={() => {}}
        applyResult={null}
        busy={false}
        compareMode={false}
      />
    );
    fireEvent.click(within(container).getByRole("button", { name: /Zatwierdź ręcznie/i }));
    const dialog = within(container).getByRole("dialog", { name: /Ręczne zatwierdzenie/i });
    fireEvent.change(within(dialog).getByLabelText(/Powód/i), { target: { value: "   " } });
    expect(within(dialog).getByRole("button", { name: /^Potwierdź wartość ręczną$/i })).toBeDisabled();
  });

  it("manual edit shows Potwierdź wartość ręczną", () => {
    const { container } = render(
      <CrmProposalView
        proposal={{
          fieldChanges: [
            {
              field: "city",
              oldValue: "Pszczyna",
              proposedValue: "Gliwice",
              status: "confirmed",
              decision: "pending",
              writable: true,
              evidence: [{ dialogueIndex: 1, text: "Gliwice" }],
            },
          ],
          conflictingFacts: [],
        }}
        onApprove={() => {}}
        onReject={() => {}}
        onResolve={() => {}}
        onApplyCrm={() => {}}
        applyResult={null}
        busy={false}
        compareMode={false}
      />
    );
    const input = within(container).getByLabelText(/Edycja wartości/i);
    fireEvent.change(input, { target: { value: "Katowice" } });
    expect(within(container).getByText("Wartość wprowadzona ręcznie")).toBeTruthy();
    expect(within(container).getByRole("button", { name: /Potwierdź wartość ręczną/i })).toBeTruthy();
    expect(within(container).queryByRole("button", { name: /^Zatwierdź$/i })).not.toBeInTheDocument();
  });

  it("after manual accept shows Potwierdzono ręcznie", () => {
    const { container } = render(
      <CrmProposalView
        proposal={{
          fieldChanges: [
            {
              field: "city",
              oldValue: null,
              proposedValue: "Siewierz",
              status: "inferred",
              decision: "accepted",
              approvalMode: "manual_override",
              humanApproved: true,
              manualOverride: true,
              source: "manual_operator",
              humanEdited: true,
              writable: true,
              evidence: [],
            },
          ],
          conflictingFacts: [],
        }}
        onApprove={() => {}}
        onReject={() => {}}
        onResolve={() => {}}
        onApplyCrm={() => {}}
        applyResult={null}
        busy={false}
        compareMode={false}
      />
    );
    expect(within(container).getAllByText("Potwierdzono ręcznie").length).toBeGreaterThan(0);
    expect(within(container).getByRole("button", { name: /^Potwierdzono ręcznie$/i })).toBeDisabled();
    expect(within(container).queryByRole("button", { name: /Potwierdź wartość ręczną/i })).not.toBeInTheDocument();
  });

  it("apply summary separates transcript and manual sources", async () => {
    const onApplyCrm = vi.fn();
    const { container } = render(
      <CrmProposalView
        proposal={{
          fieldChanges: [
            {
              field: "city",
              oldValue: "Pszczyna",
              proposedValue: "Gliwice",
              status: "confirmed",
              decision: "accepted",
              humanApproved: true,
              approvalMode: "transcript_evidence",
              source: "transcript",
              writable: true,
              evidence: [{ dialogueIndex: 8, speaker: "klient", text: "Gliwice" }],
            },
            {
              field: "dateContactCustomer",
              oldValue: null,
              proposedValue: "2026-09-12",
              status: "unknown",
              decision: "accepted",
              humanApproved: true,
              approvalMode: "manual_override",
              manualOverride: true,
              source: "manual_operator",
              manualReason: "ustalono poza rozmową",
              evidence: [],
            },
          ],
          conflictingFacts: [],
        }}
        onApprove={() => {}}
        onReject={() => {}}
        onResolve={() => {}}
        onApplyCrm={onApplyCrm}
        applyResult={null}
        busy={false}
        compareMode={false}
      />
    );
    fireEvent.click(within(container).getByRole("button", { name: /Zastosuj zatwierdzone zmiany w CRM/i }));
    expect(within(container).getByRole("heading", { name: "Potwierdzone rozmową" })).toBeInTheDocument();
    expect(within(container).getByRole("heading", { name: "Zatwierdzone ręcznie" })).toBeInTheDocument();
    expect(within(container).getByText(/Czy chcesz zapisać te zmiany w CRM/i)).toBeInTheDocument();
    fireEvent.click(within(container).getByRole("button", { name: /Tak, zapisz/i }));
    await waitFor(() =>
      expect(onApplyCrm).toHaveBeenCalledWith(["city", "dateContactCustomer"])
    );
  });

  it("blocks apply without proper approval mode", () => {
    const { container } = render(
      <CrmProposalView
        proposal={{
          fieldChanges: [
            {
              field: "city",
              oldValue: "Pszczyna",
              proposedValue: "Gliwice",
              status: "confirmed",
              decision: "accepted",
              humanApproved: true,
              // legacy: missing approvalMode
              writable: true,
              evidence: [{ dialogueIndex: 1, text: "Gliwice" }],
            },
          ],
          conflictingFacts: [],
        }}
        onApprove={() => {}}
        onReject={() => {}}
        onResolve={() => {}}
        onApplyCrm={() => {}}
        applyResult={null}
        busy={false}
        compareMode={false}
      />
    );
    expect(within(container).queryByRole("button", { name: /Zastosuj zatwierdzone/i })).not.toBeInTheDocument();
    expect(within(container).getByText(/Brak zatwierdzonych zmian gotowych do zapisu/i)).toBeTruthy();
  });

  it("shows apply result messages for both paths", () => {
    const { container } = render(
      <CrmApplyResult
        result={{
          status: "partial",
          results: [
            {
              field: "city",
              status: "applied",
              approvalMode: "transcript_evidence",
              appliedToCrm: true,
            },
            {
              field: "dateContactCustomer",
              status: "applied_manual_override",
              approvalMode: "manual_override",
              appliedToCrm: true,
            },
          ],
        }}
      />
    );
    expect(container.textContent).toContain("Zapisano na podstawie rozmowy");
    expect(container.textContent).toContain("Zapisano na podstawie ręcznej decyzji operatora");
  });
});

describe("API error surface", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("surfaces API errors from listCalls", async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 500,
      text: async () => JSON.stringify({ ok: false, error: "boom" }),
    }));
    const api = await import("../api/centralkaV2Api.js");
    await expect(api.listCalls()).rejects.toThrow(/boom|HTTP/);
  });
});
