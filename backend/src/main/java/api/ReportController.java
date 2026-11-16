package api;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import repository.ReportRepository;

@RestController
public class ReportController {

    private final ReportRepository reports = new ReportRepository();

    @GetMapping("/reports/overview")
    public ReportRepository.Overview overview() {
        return reports.overview();
    }

    @GetMapping("/reports/technician-workload")
    public List<ReportRepository.Count> technicianWorkload() {
        return reports.technicianWorkload();
    }

    @GetMapping("/reports/service-analysis")
    public List<ReportRepository.Count> serviceAnalysis() {
        return reports.serviceAnalysis();
    }
}